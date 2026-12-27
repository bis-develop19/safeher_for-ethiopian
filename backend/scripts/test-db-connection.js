'use strict';

const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({
  path: path.resolve(__dirname, '..', '.env'),
  quiet: true
});

const {
  checkDatabaseConnection,
  closeDatabase
} = require('../src/config/database');

const executionTimeout = setTimeout(() => {
  console.error('Database test exceeded 15 seconds; terminating the test process.');
  process.exit(1);
}, 15000);

function describeConnectionError(error) {
  if (error && error.code) {
    return 'Connection failed (' + error.code + ').';
  }

  const message = error && typeof error.message === 'string' ? error.message : '';
  if (/connection.*timeout|timeout.*connection/i.test(message)) {
    return 'Connection timed out before SELECT 1 completed.';
  }
  if (/ssl|tls|certificate/i.test(message)) {
    return 'SSL/TLS negotiation failed; details withheld.';
  }
  if (/authentication|password/i.test(message)) {
    return 'Database authentication failed; details withheld.';
  }
  return 'Database connection or query failed; details withheld.';
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('Database test failed: DATABASE_URL is not configured.');
    process.exitCode = 1;
    clearTimeout(executionTimeout);
    return;
  }

  try {
    await checkDatabaseConnection();
    console.log('Database test passed: SELECT 1 succeeded.');
  } catch (error) {
    console.error('Database test failed: ' + describeConnectionError(error));
    process.exitCode = 1;
  } finally {
    try {
      await closeDatabase();
    } catch (_) {
      console.error('Database pool cleanup failed.');
      process.exitCode = 1;
    } finally {
      clearTimeout(executionTimeout);
    }
  }
}

main().catch(() => {
  console.error('Database test failed unexpectedly; details withheld.');
  process.exitCode = 1;
});
