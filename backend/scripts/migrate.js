'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');
const { Pool } = require('pg');

dotenv.config({
  path: path.resolve(__dirname, '..', '.env'),
  quiet: true
});

const migrationDirectory = path.resolve(__dirname, '..', 'database', 'migrations');
const migrations = [
  { version: 12, name: 'auth_api', file: path.join(migrationDirectory, '012_auth_api.sql') },
  {
    version: 13,
    name: 'user_profile_file',
    file: path.join(migrationDirectory, '013_user_profile_file.sql')
  },
  {
    version: 14,
    name: 'registration_universities_api',
    file: path.join(migrationDirectory, '014_registration_universities_api.sql')
  }
];
const lockKey = 740219012;

async function verifyBaseline(client) {
  const schemaDirectory = path.resolve(__dirname, '..', 'database', 'schema');
  const expected = new Set();

  for (let version = 1; version <= 10; version += 1) {
    const prefix = String(version).padStart(3, '0');
    const filename = fs.readdirSync(schemaDirectory)
      .find((entry) => entry.startsWith(prefix + '_') && entry.endsWith('.sql'));
    if (!filename) {
      throw new Error('Missing baseline schema file ' + prefix);
    }
    const sql = fs.readFileSync(path.join(schemaDirectory, filename), 'utf8');
    const tablePattern = /CREATE TABLE\s+(protection\.)?([a-z_][a-z0-9_]*)/gi;
    let match;
    while ((match = tablePattern.exec(sql)) !== null) {
      expected.add((match[1] ? 'protection.' : 'public.') + match[2].toLowerCase());
    }
  }

  const result = await client.query(`
    SELECT table_schema || '.' || table_name AS object_name
    FROM information_schema.tables
    WHERE table_type = 'BASE TABLE'
      AND table_schema IN ('public', 'protection')
  `);
  const present = new Set(result.rows.map((row) => row.object_name));
  const missing = [...expected].filter((name) => !present.has(name));
  const security = await client.query(`
    SELECT
      to_regnamespace('safeher_private') IS NOT NULL AS has_private_schema,
      to_regprocedure('safeher_private.current_user_id()') IS NOT NULL AS has_identity_function,
      (SELECT count(*)::int FROM pg_policies
        WHERE schemaname IN ('public', 'protection')) AS policy_count
  `);

  if (missing.length || !security.rows[0].has_private_schema
      || !security.rows[0].has_identity_function || security.rows[0].policy_count < 100) {
    throw new Error(
      'Existing database does not match a complete SAFEHER baseline; missing '
      + (missing.length ? missing.join(', ') : 'security policies or helper objects')
    );
  }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured');
  }

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 7000,
    max: 1
  });
  const client = await pool.connect();
  let locked = false;

  try {
    await client.query('SELECT pg_advisory_lock($1)', [lockKey]);
    locked = true;
    await verifyBaseline(client);
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.safeher_schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        checksum TEXT NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    for (const migration of migrations) {
      const sql = fs.readFileSync(migration.file, 'utf8');
      const checksum = crypto.createHash('sha256').update(sql).digest('hex');
      const prior = await client.query(
        'SELECT name, checksum FROM public.safeher_schema_migrations WHERE version = $1',
        [migration.version]
      );

      if (prior.rowCount) {
        if (prior.rows[0].name !== migration.name || prior.rows[0].checksum !== checksum) {
          throw new Error('Applied migration ' + migration.version + ' differs from the checked-in migration');
        }
        console.log('Database migration ' + migration.version + ' is already applied.');
        continue;
      }

      if (migration.version > 12) {
        const previous = await client.query(
          'SELECT 1 FROM public.safeher_schema_migrations WHERE version = $1',
          [migration.version - 1]
        );
        if (!previous.rowCount) {
          throw new Error('Cannot apply migration ' + migration.version + ' before migration ' + (migration.version - 1));
        }
      }

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query(
          `INSERT INTO public.safeher_schema_migrations (version, name, checksum)
           VALUES ($1, $2, $3)`,
          [migration.version, migration.name, checksum]
        );
        await client.query('COMMIT');
        console.log('Database migration ' + migration.version + ' applied successfully.');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    if (locked) {
      await client.query('SELECT pg_advisory_unlock($1)', [lockKey]);
    }
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Database migration failed:', error.message);
  process.exitCode = 1;
});
