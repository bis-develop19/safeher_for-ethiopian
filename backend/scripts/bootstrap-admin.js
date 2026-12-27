'use strict';

const crypto = require('node:crypto');
const path = require('node:path');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');

dotenv.config({
  path: path.resolve(__dirname, '..', '.env'),
  quiet: true
});

async function main() {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL
    && process.env.BOOTSTRAP_ADMIN_EMAIL.trim().toLowerCase();
  const fullName = process.env.BOOTSTRAP_ADMIN_NAME
    && process.env.BOOTSTRAP_ADMIN_NAME.trim();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!process.env.DATABASE_URL || !email || !fullName || !password) {
    throw new Error(
      'Set DATABASE_URL, BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_NAME, and BOOTSTRAP_ADMIN_PASSWORD'
    );
  }
  if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Bootstrap password must be 12 to 72 UTF-8 bytes');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || fullName.length > 160) {
    throw new Error('Bootstrap email or name is invalid');
  }

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 7000,
    max: 1
  });
  const client = await pool.connect();
  try {
    const privileges = await client.query(
      `SELECT r.rolsuper OR r.rolbypassrls AS can_provision
       FROM pg_roles AS r WHERE r.rolname = current_user`
    );
    if (!privileges.rows[0] || !privileges.rows[0].can_provision) {
      throw new Error('Bootstrap requires the privileged Neon provisioning connection');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const userId = crypto.randomUUID();
    await client.query('BEGIN');
    const existing = await client.query(
      `SELECT count(*)::int AS count
       FROM user_roles
       WHERE role_code = 'main_admin' AND revoked_at IS NULL`
    );
    if (existing.rows[0].count !== 0) {
      throw new Error('An active Main Admin already exists; bootstrap is one-time only');
    }

    const user = await client.query(
      `INSERT INTO users (id, email, password_hash, full_name, status)
       VALUES ($1, $2, $3, $4, 'active')
       RETURNING id`,
      [userId, email, passwordHash, fullName]
    );
    const role = await client.query(
      `INSERT INTO user_roles (user_id, role_id, role_code)
       SELECT $1, id, 'main_admin' FROM roles WHERE code = 'main_admin'`,
      [user.rows[0].id]
    );
    if (!role.rowCount) {
      throw new Error('The main_admin role is not seeded; run npm run migrate first');
    }
    await client.query(
      `INSERT INTO admins (user_id, role_code)
       VALUES ($1, 'main_admin')`,
      [user.rows[0].id]
    );
    await client.query('COMMIT');
    console.log('Initial Main Admin provisioned successfully.');
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (_) {
      process.exitCode = 1;
    }
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Main Admin bootstrap failed:', error.message);
  process.exitCode = 1;
});
