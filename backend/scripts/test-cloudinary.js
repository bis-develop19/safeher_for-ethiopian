'use strict';

const path = require('node:path');
const dotenv = require('dotenv');
const { configureCloudinary } = require('../src/config/cloudinary');

dotenv.config({
  path: path.resolve(__dirname, '..', '.env'),
  quiet: true
});

async function main() {
  const cloudinary = configureCloudinary();
  try {
    await cloudinary.api.ping();
    console.log('Cloudinary connectivity test passed.');
  } catch (error) {
    console.error(
      'Cloudinary connectivity test failed:',
      error.http_code ? 'HTTP ' + error.http_code : 'provider request failed'
    );
    process.exitCode = 1;
  }
}

main().catch(() => {
  console.error('Cloudinary connectivity test failed: configuration is invalid.');
  process.exitCode = 1;
});
