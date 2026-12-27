'use strict';

const bcrypt = require('bcrypt');
const crypto = require('node:crypto');
const { withApiTransaction, withUserTransaction } = require('../config/database');
const { AppError } = require('../errors');
const {
  authenticate,
  getSessionLifetimeSeconds,
  hashToken,
  issueSession
} = require('./session');

const passwordRounds = 12;
const dummyHashPromise = bcrypt.hash(crypto.randomBytes(32).toString('hex'), passwordRounds);
const languageCodes = ['en', 'am', 'ti', 'om', 'so'];

const registrationSchema = {
  body: {
    type: 'object',
    additionalProperties: false,
    required: ['email', 'password', 'fullName'],
    properties: {
      email: { type: 'string', minLength: 3, maxLength: 254, format: 'email' },
      password: { type: 'string', minLength: 12, maxLength: 128 },
      fullName: { type: 'string', minLength: 1, maxLength: 160 },
      preferredLanguage: { type: 'string', enum: languageCodes },
      universityId: { type: 'string', format: 'uuid' },
      role: { type: 'string', minLength: 1, maxLength: 32 }
    }
  }
};

const loginSchema = {
  body: {
    type: 'object',
    additionalProperties: false,
    required: ['email', 'password'],
    properties: {
      email: { type: 'string', minLength: 3, maxLength: 254, format: 'email' },
      password: { type: 'string', minLength: 1, maxLength: 128 }
    }
  }
};

function normalizedEmail(value) {
  return value.trim().toLowerCase();
}

function assertPasswordSize(password) {
  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new AppError(400, 'INVALID_PASSWORD', 'Password must not exceed 72 UTF-8 bytes');
  }
}

function publicAccount(account) {
  return {
    id: account.id,
    email: account.email,
    fullName: account.full_name || account.fullName,
    status: account.status,
    universityId: account.university_id ?? account.universityId ?? null,
    universityName: account.university_name ?? account.universityName ?? null,
    roles: account.roles
  };
}

async function registerRoutes(app) {
  app.post('/api/auth/register', {
    schema: registrationSchema,
    config: { rateLimit: { max: 5, timeWindow: '15 minutes' } }
  }, async (request, reply) => {
    const requestedRole = request.body.role === undefined
      ? 'user'
      : request.body.role.trim().toLowerCase();
    if (requestedRole !== 'user') {
      throw new AppError(
        403,
        requestedRole === 'mentor' ? 'MENTOR_REGISTRATION_RESTRICTED' : 'ROLE_NOT_ALLOWED',
        'Only user accounts can be self-registered. Mentor and administrator accounts must be provisioned by a Main Admin.'
      );
    }

    const email = normalizedEmail(request.body.email);
    const fullName = request.body.fullName.trim();
    const preferredLanguage = request.body.preferredLanguage || 'en';
    const universityId = request.body.universityId || null;
    if (!fullName) {
      throw new AppError(400, 'INVALID_NAME', 'Full name is required');
    }
    assertPasswordSize(request.body.password);

    const passwordHash = await bcrypt.hash(request.body.password, passwordRounds);
    const userId = crypto.randomUUID();

    try {
      const result = await withUserTransaction(userId, async (client) => {
        let universityName = null;
        if (universityId) {
          const university = await client.query(
            `SELECT id, name FROM universities
             WHERE id = $1 AND status = 'active'`,
            [universityId]
          );
          if (!university.rowCount) {
            throw new AppError(400, 'INVALID_UNIVERSITY', 'Selected university is not active or was not found');
          }
          universityName = university.rows[0].name;
        }

        const user = await client.query(
          `INSERT INTO users
            (id, email, password_hash, full_name, preferred_language, status, university_id)
           VALUES ($1, $2, $3, $4, $5, 'active', $6)
           RETURNING id, email, full_name, status, university_id`,
          [userId, email, passwordHash, fullName, preferredLanguage, universityId]
        );
        const role = await client.query(
          `INSERT INTO user_roles (user_id, role_id, role_code)
           SELECT $1, id, code FROM roles WHERE code = 'user'
           RETURNING role_code`,
          [userId]
        );
        if (!role.rowCount) {
          throw new Error('The required user role has not been seeded');
        }
        const token = await issueSession(client, userId, request);
        return {
          account: {
            ...user.rows[0],
            university_name: universityName,
            roles: ['user']
          },
          token
        };
      });

      return reply.code(201).send({
        user: publicAccount(result.account),
        accessToken: result.token,
        tokenType: 'Bearer',
        expiresIn: getSessionLifetimeSeconds()
      });
    } catch (error) {
      if (error.code === '23505') {
        throw new AppError(409, 'EMAIL_ALREADY_REGISTERED', 'An account with this email already exists');
      }
      throw error;
    }
  });

  app.post('/api/auth/login', {
    schema: loginSchema,
    config: { rateLimit: { max: 10, timeWindow: '15 minutes' } }
  }, async (request, reply) => {
    assertPasswordSize(request.body.password);
    const email = normalizedEmail(request.body.email);
    const result = await withApiTransaction((client) => client.query(
      'SELECT * FROM safeher_private.login_account($1)',
      [email]
    ));
    const account = result.rows[0];
    const hashToCheck = account ? account.password_hash : await dummyHashPromise;
    const matches = await bcrypt.compare(request.body.password, hashToCheck);
    if (!account || !matches || account.account_status !== 'active'
        || !account.role_codes.length) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
    }

    const session = await withUserTransaction(account.user_id, async (client) => {
      const updated = await client.query(
        `UPDATE users SET last_login_at = now(), updated_at = now()
         WHERE id = $1 AND status = 'active' AND deleted_at IS NULL
         RETURNING id, university_id`,
        [account.user_id]
      );
      if (!updated.rowCount) {
        throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
      }
      const universityId = updated.rows[0].university_id || null;
      let universityName = null;
      if (universityId) {
        const university = await client.query(
          'SELECT name FROM universities WHERE id = $1',
          [universityId]
        );
        universityName = university.rows[0]?.name || null;
      }
      const token = await issueSession(client, account.user_id, request);
      return { token, universityId, universityName };
    });

    return {
      user: {
        id: account.user_id,
        email,
        fullName: account.full_name,
        universityId: session.universityId,
        universityName: session.universityName,
        roles: account.role_codes,
        status: account.account_status
      },
      accessToken: session.token,
      tokenType: 'Bearer',
      expiresIn: getSessionLifetimeSeconds()
    };
  });

  app.post('/api/auth/logout', { preHandler: authenticate }, async (request, reply) => {
    await withUserTransaction(request.authUser.id, async (client) => {
      await client.query(
        `UPDATE authentication_sessions SET revoked_at = now()
         WHERE user_id = $1 AND token_hash = $2 AND revoked_at IS NULL`,
        [request.authUser.id, request.authUser.tokenHash]
      );
    });
    return reply.code(204).send();
  });

  app.get('/api/auth/me', { preHandler: authenticate }, async (request) => ({
    user: {
      id: request.authUser.id,
      email: request.authUser.email,
      fullName: request.authUser.fullName,
      universityId: request.authUser.universityId,
      universityName: request.authUser.universityName,
      status: request.authUser.status,
      roles: request.authUser.roles
    }
  }));
}

module.exports = { registerRoutes };
