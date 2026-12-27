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

test('Registration, active universities, role rules, bcrypt persistence, JWT sessions, and RLS enforcement', {
  skip: process.env.SAFEHER_ALLOW_DATABASE_TESTS !== 'true'
}, async () => {
  assert.ok(process.env.DATABASE_URL, 'DATABASE_URL is required');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 7000,
    max: 1
  });

  const suffix = crypto.randomUUID().replace(/-/g, '').slice(0, 10);
  const activeUniCode = 'ACT' + suffix.slice(0, 7).toUpperCase();
  const inactiveUniCode = 'INA' + suffix.slice(0, 7).toUpperCase();
  const activeUniName = 'SAFEHER Integration Active ' + suffix;
  const inactiveUniName = 'SAFEHER Integration Inactive ' + suffix;

  const userEmail = 'safeher-reg-user-' + suffix + '@example.com';
  const userEmailMixedCase = 'SAFEHER-REG-USER-' + suffix.toUpperCase() + '@EXAMPLE.COM';
  const userPassword = 'TestPass!1234-' + suffix;
  const userIds = [];
  const universityIds = [];

  try {
    await app.ready();
    await checkDatabaseConnection();

    // Verify safeher_api cannot bypass RLS or act as superuser.
    const roleCheck = await pool.query(
      `SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = 'safeher_api'`
    );
    assert.equal(roleCheck.rowCount, 1);
    assert.equal(roleCheck.rows[0].rolsuper, false);
    assert.equal(roleCheck.rows[0].rolbypassrls, false);

    // Seed temporary active & inactive universities via provisioning pool (cleaned up in finally).
    const activeUniRes = await pool.query(
      `INSERT INTO universities (code, name, city, region, country_code, status)
       VALUES ($1, $2, 'Addis Ababa', 'Addis Ababa', 'ET', 'active')
       RETURNING id`,
      [activeUniCode, activeUniName]
    );
    const activeUniId = activeUniRes.rows[0].id;
    universityIds.push(activeUniId);

    const inactiveUniRes = await pool.query(
      `INSERT INTO universities (code, name, city, region, country_code, status)
       VALUES ($1, $2, 'Hawassa', 'Sidama', 'ET', 'inactive')
       RETURNING id`,
      [inactiveUniCode, inactiveUniName]
    );
    const inactiveUniId = inactiveUniRes.rows[0].id;
    universityIds.push(inactiveUniId);

    // 1. Public GET /api/universities returns ONLY active universities.
    const uniListRes = await app.inject({
      method: 'GET',
      url: '/api/universities'
    });
    assert.equal(uniListRes.statusCode, 200, uniListRes.body);
    const listedIds = uniListRes.json().universities.map((u) => u.id);
    assert.ok(listedIds.includes(activeUniId), 'Active university must appear in GET /api/universities');
    assert.ok(!listedIds.includes(inactiveUniId), 'Inactive university must NOT appear in GET /api/universities');

    // 2. Unauthenticated admin university & mentor endpoints are denied (401).
    const unauthAdminUnis = await app.inject({ method: 'GET', url: '/api/admin/universities' });
    assert.equal(unauthAdminUnis.statusCode, 401);
    const unauthCreateUni = await app.inject({
      method: 'POST',
      url: '/api/admin/universities',
      payload: { code: 'UNAUTH1', name: 'Denied', city: 'X', region: 'Y' }
    });
    assert.equal(unauthCreateUni.statusCode, 401);
    const unauthCreateMentor = await app.inject({
      method: 'POST',
      url: '/api/admin/mentors',
      payload: { email: 'unauth-mentor-' + suffix + '@example.com', password: userPassword, fullName: 'Denied Mentor' }
    });
    assert.equal(unauthCreateMentor.statusCode, 401);

    // 3. Invalid registration inputs are rejected (400).
    const invalidEmailRes = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      remoteAddress: '10.0.0.1',
      payload: { fullName: 'Test User', email: 'not-an-email', password: userPassword, universityId: activeUniId, role: 'user' }
    });
    assert.equal(invalidEmailRes.statusCode, 400);

    const shortPasswordRes = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      remoteAddress: '10.0.0.2',
      payload: { fullName: 'Test User', email: 'short-' + suffix + '@example.com', password: 'short', universityId: activeUniId, role: 'user' }
    });
    assert.equal(shortPasswordRes.statusCode, 400);

    const longPasswordRes = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      remoteAddress: '10.0.0.3',
      payload: { fullName: 'Test User', email: 'long-' + suffix + '@example.com', password: 'a'.repeat(73), universityId: activeUniId, role: 'user' }
    });
    assert.equal(longPasswordRes.statusCode, 400);

    const blankNameRes = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      remoteAddress: '10.0.0.4',
      payload: { fullName: '   ', email: 'blank-' + suffix + '@example.com', password: userPassword, universityId: activeUniId, role: 'user' }
    });
    assert.equal(blankNameRes.statusCode, 400);

    // Inactive university must be rejected (400) by backend AND RLS.
    const inactiveUniReg = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      remoteAddress: '10.0.0.5',
      payload: { fullName: 'Inactive Uni User', email: 'inact-' + suffix + '@example.com', password: userPassword, universityId: inactiveUniId, role: 'user' }
    });
    assert.equal(inactiveUniReg.statusCode, 400);
    assert.equal(inactiveUniReg.json().code, 'INVALID_UNIVERSITY');

    // Non-existent university UUID must be rejected (400).
    const missingUniReg = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      remoteAddress: '10.0.0.6',
      payload: { fullName: 'Missing Uni User', email: 'miss-' + suffix + '@example.com', password: userPassword, universityId: crypto.randomUUID(), role: 'user' }
    });
    assert.equal(missingUniReg.statusCode, 400);

    // 4. Role escalation attempts on public registration MUST be rejected (403).
    let roleIdx = 20;
    for (const forbiddenRole of ['mentor', 'main_admin', 'university_admin', 'admin']) {
      roleIdx += 1;
      const escalationRes = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        remoteAddress: `10.0.0.${roleIdx}`,
        payload: {
          fullName: 'Escalation Attempt',
          email: 'esc-' + forbiddenRole + '-' + suffix + '@example.com',
          password: userPassword,
          universityId: activeUniId,
          role: forbiddenRole
        }
      });
      assert.equal(escalationRes.statusCode, 403, `Role ${forbiddenRole} must be denied`);
    }

    // 5. Direct RLS test under safeher_api: inserting a user with an inactive university fails with 42501.
    const rlsClient = await pool.connect();
    const rlsUserId = crypto.randomUUID();
    const rlsHash = await bcrypt.hash(userPassword, 12);
    try {
      await rlsClient.query('BEGIN');
      await rlsClient.query('SET LOCAL ROLE safeher_api');
      await rlsClient.query("SELECT set_config('safeher.user_id', $1, true)", [rlsUserId]);
      await assert.rejects(
        () => rlsClient.query(
          `INSERT INTO users (id, email, password_hash, full_name, status, university_id)
           VALUES ($1, $2, $3, 'RLS Denied User', 'active', $4)`,
          [rlsUserId, 'rls-denied-' + suffix + '@example.com', rlsHash, inactiveUniId]
        ),
        (err) => err.code === '42501'
      );
      await rlsClient.query('ROLLBACK');
    } finally {
      rlsClient.release();
    }

    // 6. Valid USER registration with fullName, email, password, universityId, role='user'.
    // Note: rate limit for /api/auth/register is 5/15m per IP, so use distinct remoteAddress per scenario.
    const registerRes = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      remoteAddress: '10.0.0.10',
      payload: {
        fullName: 'Integration Test Learner',
        email: userEmail,
        password: userPassword,
        universityId: activeUniId,
        role: 'user',
        preferredLanguage: 'en'
      }
    });
    assert.equal(registerRes.statusCode, 201, registerRes.body);
    const regBody = registerRes.json();
    assert.ok(regBody.accessToken);
    assert.equal(regBody.tokenType, 'Bearer');
    assert.equal(regBody.user.email, userEmail);
    assert.equal(regBody.user.fullName, 'Integration Test Learner');
    assert.equal(regBody.user.universityId, activeUniId);
    assert.equal(regBody.user.universityName, activeUniName);
    assert.deepEqual(regBody.user.roles, ['user']);
    assert.equal(regBody.user.status, 'active');
    assert.equal(Object.hasOwn(regBody.user, 'passwordHash'), false);
    assert.equal(Object.hasOwn(regBody.user, 'password_hash'), false);
    userIds.push(regBody.user.id);

    // 7. Verify database persistence in Neon: bcrypt hash (never plaintext), university_id, role, session hash.
    const dbUser = await pool.query(
      `SELECT id, email, password_hash, full_name, status, university_id, email_verified_at
       FROM users WHERE id = $1`,
      [regBody.user.id]
    );
    assert.equal(dbUser.rowCount, 1);
    assert.equal(dbUser.rows[0].email, userEmail);
    assert.equal(dbUser.rows[0].university_id, activeUniId);
    assert.equal(dbUser.rows[0].email_verified_at, null);
    assert.notEqual(dbUser.rows[0].password_hash, userPassword);
    assert.match(dbUser.rows[0].password_hash, /^\$2[aby]\$12\$/);
    assert.equal(await bcrypt.compare(userPassword, dbUser.rows[0].password_hash), true);

    const dbRole = await pool.query(
      `SELECT role_code FROM user_roles WHERE user_id = $1 AND revoked_at IS NULL`,
      [regBody.user.id]
    );
    assert.deepEqual(dbRole.rows.map((r) => r.role_code), ['user']);

    const dbSession = await pool.query(
      `SELECT token_hash, revoked_at FROM authentication_sessions WHERE user_id = $1`,
      [regBody.user.id]
    );
    assert.equal(dbSession.rowCount, 1);
    assert.equal(dbSession.rows[0].token_hash.length, 32);
    assert.equal(dbSession.rows[0].revoked_at, null);

    // 8. Duplicate email (case-insensitive & whitespace trimmed) rejected with 409.
    const dupRes = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      remoteAddress: '10.0.0.11',
      payload: {
        fullName: 'Duplicate User',
        email: userEmailMixedCase,
        password: userPassword,
        universityId: activeUniId,
        role: 'user'
      }
    });
    assert.equal(dupRes.statusCode, 409, dupRes.body);
    assert.equal(dupRes.json().code, 'EMAIL_ALREADY_REGISTERED');

    // 9. Wrong password login -> 401; nonexistent email -> 401.
    const wrongPassRes = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      remoteAddress: '10.0.0.12',
      payload: { email: userEmail, password: 'WrongPassword!1234' }
    });
    assert.equal(wrongPassRes.statusCode, 401);

    const missingUserRes = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      remoteAddress: '10.0.0.12',
      payload: { email: 'nobody-' + suffix + '@example.com', password: userPassword }
    });
    assert.equal(missingUserRes.statusCode, 401);

    // 10. Real login returns valid JWT session with university & roles.
    const loginRes = await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      remoteAddress: '10.0.0.13',
      payload: { email: userEmail, password: userPassword }
    });
    assert.equal(loginRes.statusCode, 200, loginRes.body);
    const loginBody = loginRes.json();
    assert.ok(loginBody.accessToken);
    assert.equal(loginBody.user.universityId, activeUniId);
    assert.equal(loginBody.user.universityName, activeUniName);
    assert.deepEqual(loginBody.user.roles, ['user']);

    // 11. /api/auth/me and /api/users/me verify JWT and return persisted data.
    const meRes = await app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { authorization: 'Bearer ' + loginBody.accessToken }
    });
    assert.equal(meRes.statusCode, 200, meRes.body);
    assert.equal(meRes.json().user.universityId, activeUniId);

    const profileRes = await app.inject({
      method: 'GET',
      url: '/api/users/me',
      headers: { authorization: 'Bearer ' + loginBody.accessToken }
    });
    assert.equal(profileRes.statusCode, 200, profileRes.body);
    assert.equal(profileRes.json().user.universityName, activeUniName);

    // 12. Regular user CANNOT access admin university or mentor endpoints (403).
    const userDeniedUnis = await app.inject({
      method: 'GET',
      url: '/api/admin/universities',
      headers: { authorization: 'Bearer ' + loginBody.accessToken }
    });
    assert.equal(userDeniedUnis.statusCode, 403);

    const userDeniedUniCreate = await app.inject({
      method: 'POST',
      url: '/api/admin/universities',
      headers: { authorization: 'Bearer ' + loginBody.accessToken },
      payload: { code: 'DENY1', name: 'Denied Uni', city: 'X', region: 'Y' }
    });
    assert.equal(userDeniedUniCreate.statusCode, 403);

    const userDeniedMentorCreate = await app.inject({
      method: 'POST',
      url: '/api/admin/mentors',
      headers: { authorization: 'Bearer ' + loginBody.accessToken },
      payload: { email: 'deny-m-' + suffix + '@example.com', password: userPassword, fullName: 'Denied' }
    });
    assert.equal(userDeniedMentorCreate.statusCode, 403);

    const userDeniedMentorsList = await app.inject({
      method: 'GET',
      url: '/api/admin/mentors',
      headers: { authorization: 'Bearer ' + loginBody.accessToken }
    });
    assert.equal(userDeniedMentorsList.statusCode, 403);

    // 13. Logout revokes JWT session in Neon; subsequent /api/auth/me returns 401.
    const logoutRes = await app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      headers: { authorization: 'Bearer ' + loginBody.accessToken }
    });
    assert.equal(logoutRes.statusCode, 204);

    const afterLogoutMe = await app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { authorization: 'Bearer ' + loginBody.accessToken }
    });
    assert.equal(afterLogoutMe.statusCode, 401);

    // 14. Verify safeher_api RLS blocks non-main_admin university INSERT even at DB level.
    const rlsUniClient = await pool.connect();
    try {
      await rlsUniClient.query('BEGIN');
      await rlsUniClient.query('SET LOCAL ROLE safeher_api');
      await rlsUniClient.query("SELECT set_config('safeher.user_id', $1, true)", [regBody.user.id]);
      await assert.rejects(
        () => rlsUniClient.query(
          `INSERT INTO universities (code, name, city, region, country_code, status)
           VALUES ($1, $2, 'Test', 'Test', 'ET', 'active')`,
          ['RLS' + suffix.slice(0, 7).toUpperCase(), 'Should Fail ' + suffix]
        ),
        (err) => err.code === '42501'
      );
      await rlsUniClient.query('ROLLBACK');
    } finally {
      rlsUniClient.release();
    }

    // 15. Verify Main Admin RLS allows university INSERT/UPDATE and mentor provisioning (in rolled-back transaction).
    const existingAdmin = await pool.query(
      `SELECT user_id FROM user_roles WHERE role_code = 'main_admin' AND revoked_at IS NULL LIMIT 1`
    );
    if (existingAdmin.rowCount === 1) {
      const adminId = existingAdmin.rows[0].user_id;
      const adminRlsClient = await pool.connect();
      try {
        await adminRlsClient.query('BEGIN');
        await adminRlsClient.query('SET LOCAL ROLE safeher_api');
        await adminRlsClient.query("SELECT set_config('safeher.user_id', $1, true)", [adminId]);

        const createdUni = await adminRlsClient.query(
          `INSERT INTO universities (code, name, city, region, country_code, status)
           VALUES ($1, $2, 'Addis Ababa', 'Addis Ababa', 'ET', 'inactive')
           RETURNING id, status`,
          ['ADM' + suffix.slice(0, 7).toUpperCase(), 'Admin RLS Test ' + suffix]
        );
        assert.equal(createdUni.rows[0].status, 'inactive');

        const activatedUni = await adminRlsClient.query(
          `UPDATE universities SET status = 'active' WHERE id = $1 RETURNING status`,
          [createdUni.rows[0].id]
        );
        assert.equal(activatedUni.rows[0].status, 'active');

        const mentorId = crypto.randomUUID();
        const mentorHash = await bcrypt.hash(userPassword, 12);
        await adminRlsClient.query(
          `INSERT INTO users (id, email, password_hash, full_name, status, university_id)
           VALUES ($1, $2, $3, 'Admin RLS Mentor', 'active', $4)`,
          [mentorId, 'rls-mentor-' + suffix + '@example.com', mentorHash, createdUni.rows[0].id]
        );
        await adminRlsClient.query(
          `INSERT INTO user_roles (user_id, role_id, role_code, granted_by_user_id)
           SELECT $1, id, code, $2 FROM roles WHERE code = 'mentor'`,
          [mentorId, adminId]
        );
        await adminRlsClient.query(
          `INSERT INTO mentors (user_id, expertise) VALUES ($1, 'STEM Mentoring')`,
          [mentorId]
        );
        await adminRlsClient.query('ROLLBACK');
      } finally {
        adminRlsClient.release();
      }
    }
  } finally {
    try {
      await pool.query('BEGIN');
      if (userIds.length) {
        await pool.query('DELETE FROM authentication_sessions WHERE user_id = ANY($1::uuid[])', [userIds]);
        await pool.query('DELETE FROM mentors WHERE user_id = ANY($1::uuid[])', [userIds]);
        await pool.query('DELETE FROM user_roles WHERE user_id = ANY($1::uuid[])', [userIds]);
        await pool.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [userIds]);
      }
      if (universityIds.length) {
        await pool.query('DELETE FROM universities WHERE id = ANY($1::uuid[])', [universityIds]);
      }
      await pool.query('COMMIT');
    } catch (cleanupErr) {
      await pool.query('ROLLBACK').catch(() => {});
      throw cleanupErr;
    } finally {
      await app.close();
      await closeDatabase();
      await pool.end();
    }
  }
});
