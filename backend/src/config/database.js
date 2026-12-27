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
      connectionTimeoutMillis: 5000
    });
  }

  return pool;
}

async function checkDatabaseConnection() {
  await getPool().query('SELECT 1');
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
  closeDatabase
};