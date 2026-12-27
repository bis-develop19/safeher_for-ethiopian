'use strict';

const { Pool } = require('pg');

let pool;

function getPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not configured');
  }

  if (!pool) {
    pool = new Pool({
      connectionString,
      connectionTimeoutMillis: 7000,
      max: 10,
      idleTimeoutMillis: 30000
    });
  }

  return pool;
}

async function checkDatabaseConnection() {
  return withApiTransaction(async (client) => {
    const result = await client.query(
      'SELECT current_user = $1 AS restricted_role',
      ['safeher_api']
    );
    if (!result.rows[0].restricted_role) {
      throw new Error('Database connection did not assume the restricted API role');
    }
  });
}

async function withApiTransaction(operation) {
  const client = await getPool().connect();

  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE safeher_api');
    const result = await operation(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      error.rollbackError = rollbackError;
    }
    throw error;
  } finally {
    client.release();
  }
}

async function withUserTransaction(userId, operation) {
  return withApiTransaction(async (client) => {
    await client.query(
      "SELECT set_config('safeher.user_id', $1, true)",
      [userId]
    );
    return operation(client);
  });
}

async function closeDatabase() {
  if (pool) {
    const activePool = pool;
    pool = undefined;
    await activePool.end();
  }
}

module.exports = {
  checkDatabaseConnection,
  closeDatabase,
  getPool,
  withApiTransaction,
  withUserTransaction
};