'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const dotenv = require('dotenv');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');

dotenv.config({
  path: path.resolve(__dirname, '..', '.env'),
  quiet: true
});

const app = require('../server');
const { checkDatabaseConnection, closeDatabase } = require('../src/config/database');

test('Neon-backed registration, login, role access, profiles, and private upload', {
  skip: process.env.SAFEHER_ALLOW_DATABASE_TESTS !== 'true'
}, async () => {
  assert.ok(process.env.DATABASE_URL, 'DATABASE_URL is required');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 7000,
    max: 1
  });
  const userIds = [];
  const trackedEmails = [];
  const cloudinaryAssets = [];
  let universityId;
  const cloudinary = require('../src/config/cloudinary').configureCloudinary();

  try {
    await app.ready();
    await checkDatabaseConnection();

    const roleCheck = await pool.query(
      `SELECT rolsuper, rolbypassrls
       FROM pg_roles WHERE rolname = 'safeher_api'`
    );
    assert.equal(roleCheck.rowCount, 1);
    assert.equal(roleCheck.rows[0].rolsuper, false);
    assert.equal(roleCheck.rows[0].rolbypassrls, false);

    const activeAdmin = await pool.query(
      `SELECT count(*)::int AS count FROM user_roles
       WHERE role_code = 'main_admin' AND revoked_at IS NULL`
    );
    assert.equal(activeAdmin.rows[0].count, 0, 'Integration tests require no active Main Admin');

    const suffix = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
    const adminEmail = 'safeher-test-admin-' + suffix + '@example.com';
    const adminPassword = crypto.randomBytes(18).toString('base64url');
    const adminId = crypto.randomUUID();
    userIds.push(adminId);
    trackedEmails.push(adminEmail);

    const university = await pool.query(
      `INSERT INTO universities (code, name, city, region, country_code)
       VALUES ($1, $2, 'Test City', 'Test Region', 'ET')
       RETURNING id`,
      ['T' + suffix.slice(0, 9).toUpperCase(), 'SAFEHER Test ' + suffix]
    );
    universityId = university.rows[0].id;

    await pool.query('BEGIN');
    try {
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      await pool.query(
        `INSERT INTO users (id, email, password_hash, full_name, status)
         VALUES ($1, $2, $3, 'Temporary Integration Admin', 'active')`,
        [adminId, adminEmail, passwordHash]
      );
      await pool.query(
        `INSERT INTO user_roles (user_id, role_id, role_code)
         SELECT $1, id, 'main_admin' FROM roles WHERE code = 'main_admin'`,
        [adminId]
      );
      await pool.query(
        `INSERT INTO admins (user_id, role_code) VALUES ($1, 'main_admin')`,
        [adminId]
      );
      await pool.query('COMMIT');
    } catch (error) {
      await pool.query('ROLLBACK');
      throw error;
    }

    const email = 'safeher-test-user-' + suffix + '@example.com';
    trackedEmails.push(email);
    const password = crypto.randomBytes(18).toString('base64url');
    const registered = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { email, password, fullName: 'Integration User' }
    });
    assert.equal(registered.statusCode, 201, registered.body);
    const registeredBody = registered.json();
    assert.deepEqual(registeredBody.user.roles, ['user']);
    assert.equal(registeredBody.user.status, 'active');
    assert.ok(registeredBody.accessToken);
    assert.equal(Object.hasOwn(registeredBody, 'passwordHash'), false);
    userIds.push(registeredBody.user.id);

    const duplicate = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { email, password, fullName: 'Duplicate User' }
    });
    assert.equal(duplicate.statusCode, 409);

    const wrongPassword = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email, password: crypto.randomBytes(18).toString('base64url') }
    });
    assert.equal(wrongPassword.statusCode, 401);

    const login = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email, password }
    });
    assert.equal(login.statusCode, 200, login.body);
    const userToken = login.json().accessToken;
    assert.deepEqual(login.json().user.roles, ['user']);

    const me = await app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { authorization: 'Bearer ' + userToken }
    });
    assert.equal(me.statusCode, 200, me.body);
    assert.equal(me.json().user.email, email);

    const userProfile = await app.inject({
      method: 'PATCH',
      url: '/api/users/me',
      headers: { authorization: 'Bearer ' + userToken },
      payload: { fullName: 'Updated Integration User', preferredLanguage: 'am' }
    });
    assert.equal(userProfile.statusCode, 200, userProfile.body);
    assert.equal(userProfile.json().user.fullName, 'Updated Integration User');
    assert.equal(userProfile.json().user.preferredLanguage, 'am');

    const deniedMentorCreate = await app.inject({
      method: 'POST',
      url: '/api/admin/mentors',
      headers: { authorization: 'Bearer ' + userToken },
      payload: {
        email: 'denied-' + suffix + '@example.com',
        password,
        fullName: 'Must Not Be Created'
      }
    });
    assert.equal(deniedMentorCreate.statusCode, 403);

    const adminLogin = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: adminEmail, password: adminPassword }
    });
    assert.equal(adminLogin.statusCode, 200, adminLogin.body);
    const adminToken = adminLogin.json().accessToken;
    assert.deepEqual(adminLogin.json().user.roles, ['main_admin']);

    const mentorEmail = 'safeher-test-mentor-' + suffix + '@example.com';
    trackedEmails.push(mentorEmail);
    const mentorPassword = crypto.randomBytes(18).toString('base64url');
    const createdMentor = await app.inject({
      method: 'POST',
      url: '/api/admin/mentors',
      headers: { authorization: 'Bearer ' + adminToken },
      payload: {
        email: mentorEmail,
        password: mentorPassword,
        fullName: 'Integration Mentor',
        expertise: 'Mentoring'
      }
    });
    assert.equal(createdMentor.statusCode, 201, createdMentor.body);
    const mentorId = createdMentor.json().user.id;
    userIds.push(mentorId);

    const mentorLogin = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: mentorEmail, password: mentorPassword }
    });
    assert.equal(mentorLogin.statusCode, 200, mentorLogin.body);
    const mentorToken = mentorLogin.json().accessToken;
    const mentorProfile = await app.inject({
      method: 'PATCH',
      url: '/api/mentors/me',
      headers: { authorization: 'Bearer ' + mentorToken },
      payload: { bio: 'Verified integration profile' }
    });
    assert.equal(mentorProfile.statusCode, 200, mentorProfile.body);
    assert.equal(mentorProfile.json().mentor.bio, 'Verified integration profile');

    const universityAdminEmail = 'safeher-test-university-admin-' + suffix + '@example.com';
    trackedEmails.push(universityAdminEmail);
    const universityAdminPassword = crypto.randomBytes(18).toString('base64url');
    const createdUniversityAdmin = await app.inject({
      method: 'POST',
      url: '/api/admin/university-admins',
      headers: { authorization: 'Bearer ' + adminToken },
      payload: {
        email: universityAdminEmail,
        password: universityAdminPassword,
        fullName: 'Integration University Admin',
        universityId,
        jobTitle: 'Integration Tester'
      }
    });
    assert.equal(createdUniversityAdmin.statusCode, 201, createdUniversityAdmin.body);
    const universityAdminId = createdUniversityAdmin.json().user.id;
    userIds.push(universityAdminId);

    const universityAdminLogin = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: universityAdminEmail, password: universityAdminPassword }
    });
    assert.equal(universityAdminLogin.statusCode, 200, universityAdminLogin.body);
    assert.deepEqual(universityAdminLogin.json().user.roles, ['university_admin']);
    const deniedAdmin = await app.inject({
      method: 'POST',
      url: '/api/admin/mentors',
      headers: { authorization: 'Bearer ' + universityAdminLogin.json().accessToken },
      payload: {
        email: 'denied-mentor-' + suffix + '@example.com',
        password,
        fullName: 'Must Not Be Created'
      }
    });
    assert.equal(deniedAdmin.statusCode, 403);

    const invalidToken = await app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { authorization: 'Bearer invalid.token.value' }
    });
    assert.equal(invalidToken.statusCode, 401);

    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXioAAAAASUVORK5CYII=',
      'base64'
    );
    const boundary = 'safeher-' + suffix;
    const multipartBody = Buffer.concat([
      Buffer.from(
        '--' + boundary + '\r\n'
        + 'Content-Disposition: form-data; name="file"; filename="test.png"\r\n'
        + 'Content-Type: image/png\r\n\r\n'
      ),
      png,
      Buffer.from('\r\n--' + boundary + '--\r\n')
    ]);
    const upload = await app.inject({
      method: 'POST',
      url: '/api/files/profile',
      headers: {
        authorization: 'Bearer ' + userToken,
        'content-type': 'multipart/form-data; boundary=' + boundary
      },
      payload: multipartBody
    });
    assert.equal(upload.statusCode, 201, upload.body);
    const uploadedFile = upload.json().file;
    assert.ok(uploadedFile.id);
    assert.ok(uploadedFile.url);
    assert.ok(uploadedFile.identifier);
    cloudinaryAssets.push({
      publicId: uploadedFile.identifier,
      resourceType: 'image'
    });

    const persistedFile = await pool.query(
      `SELECT storage_url, object_key FROM file_metadata WHERE id = $1`,
      [uploadedFile.id]
    );
    assert.equal(persistedFile.rowCount, 1);
    assert.equal(persistedFile.rows[0].storage_url, uploadedFile.url);
    assert.equal(persistedFile.rows[0].object_key, uploadedFile.identifier);

    const linkedProfile = await app.inject({
      method: 'GET',
      url: '/api/users/me',
      headers: { authorization: 'Bearer ' + userToken }
    });
    assert.equal(linkedProfile.statusCode, 200, linkedProfile.body);
    assert.equal(linkedProfile.json().user.profileFileId, uploadedFile.id);

    const download = await app.inject({
      method: 'GET',
      url: '/api/files/' + uploadedFile.id + '/download',
      headers: { authorization: 'Bearer ' + userToken }
    });
    assert.equal(download.statusCode, 200, download.body);
    assert.ok(download.json().url);
    assert.ok(download.json().expiresAt > Math.floor(Date.now() / 1000));
    const downloadedImage = await fetch(download.json().url);
    assert.equal(downloadedImage.status, 200, 'signed profile image URL is accessible');
    await downloadedImage.arrayBuffer();

    const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n');
    const documentBoundary = 'safeher-document-' + suffix;
    const documentBody = Buffer.concat([
      Buffer.from(
        '--' + documentBoundary + '\r\n'
        + 'Content-Disposition: form-data; name="file"; filename="test.pdf"\r\n'
        + 'Content-Type: application/pdf\r\n\r\n'
      ),
      pdf,
      Buffer.from('\r\n--' + documentBoundary + '--\r\n')
    ]);
    const documentUpload = await app.inject({
      method: 'POST',
      url: '/api/files/documents',
      headers: {
        authorization: 'Bearer ' + userToken,
        'content-type': 'multipart/form-data; boundary=' + documentBoundary
      },
      payload: documentBody
    });
    assert.equal(documentUpload.statusCode, 201, documentUpload.body);
    const uploadedDocument = documentUpload.json().file;
    assert.equal(uploadedDocument.contentType, 'application/pdf');
    cloudinaryAssets.push({
      publicId: uploadedDocument.identifier,
      resourceType: 'raw'
    });
    const documentDownload = await app.inject({
      method: 'GET',
      url: '/api/files/' + uploadedDocument.id + '/download',
      headers: { authorization: 'Bearer ' + userToken }
    });
    assert.equal(documentDownload.statusCode, 200, documentDownload.body);
    const downloadedPdf = await fetch(documentDownload.json().url);
    assert.equal(downloadedPdf.status, 200, 'signed document URL is accessible');
    await downloadedPdf.arrayBuffer();

    const logout = await app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      headers: { authorization: 'Bearer ' + userToken }
    });
    assert.equal(logout.statusCode, 204);
    const revokedSession = await app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { authorization: 'Bearer ' + userToken }
    });
    assert.equal(revokedSession.statusCode, 401);
  } finally {
    let cleanupError;
    try {
      for (const asset of cloudinaryAssets) {
        await cloudinary.uploader.destroy(asset.publicId, {
          resource_type: asset.resourceType,
          type: 'authenticated',
          invalidate: true
        });
      }
    } catch (error) {
      cleanupError = error;
    }
    try {
      const matchingUsers = trackedEmails.length
        ? await pool.query('SELECT id FROM users WHERE email = ANY($1::text[])', [trackedEmails])
        : { rows: [] };
      const ids = [...new Set([
        ...userIds,
        ...matchingUsers.rows.map((row) => row.id)
      ])];
      if (ids.length) {
        await pool.query('BEGIN');
        try {
          await pool.query(
            `DELETE FROM admin_assignments
             WHERE admin_user_id = ANY($1::uuid[])
                OR assigned_by_user_id = ANY($1::uuid[])`,
            [ids]
          );
          await pool.query('DELETE FROM admins WHERE user_id = ANY($1::uuid[])', [ids]);
          await pool.query('DELETE FROM mentors WHERE user_id = ANY($1::uuid[])', [ids]);
          await pool.query('DELETE FROM file_metadata WHERE owner_user_id = ANY($1::uuid[])', [ids]);
          await pool.query('DELETE FROM user_roles WHERE user_id = ANY($1::uuid[])', [ids]);
          await pool.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [ids]);
          if (universityId) {
            await pool.query('DELETE FROM universities WHERE id = $1', [universityId]);
          }
          await pool.query('COMMIT');
        } catch (error) {
          await pool.query('ROLLBACK');
          throw error;
        }
      } else if (universityId) {
        await pool.query('DELETE FROM universities WHERE id = $1', [universityId]);
      }
    } catch (error) {
      cleanupError = cleanupError || error;
    } finally {
      await app.close();
      await closeDatabase();
      await pool.end();
    }
    if (cleanupError) {
      throw cleanupError;
    }
  }
});
