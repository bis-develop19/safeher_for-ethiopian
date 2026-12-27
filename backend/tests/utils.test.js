'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { detectType } = require('../src/routes/files');
const { hashToken } = require('../src/auth/session');

test('file signatures accept the supported formats and reject unrecognized content', () => {
  const pngHeader = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  assert.deepEqual(detectType(pngHeader), {
    contentType: 'image/png',
    resourceType: 'image'
  });
  assert.deepEqual(detectType(Buffer.from('%PDF-1.7')), {
    contentType: 'application/pdf',
    resourceType: 'raw'
  });
  assert.equal(detectType(Buffer.from('<script>alert(1)</script>')), null);
});

test('bearer session storage uses a stable 32-byte SHA-256 digest', () => {
  const token = crypto.randomBytes(32).toString('hex');
  const first = hashToken(token);
  assert.equal(first.length, 32);
  assert.deepEqual(hashToken(token), first);
  assert.notDeepEqual(hashToken(token + 'x'), first);
});
