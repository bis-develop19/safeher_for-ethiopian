'use strict';

const crypto = require('node:crypto');
const net = require('node:net');
const jwt = require('jsonwebtoken');
const { withUserTransaction } = require('../config/database');
const { AppError } = require('../errors');

const sessionLifetimeSeconds = 15 * 60;
const issuer = 'safeher-api';
const audience = 'safeher-client';
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must contain at least 32 bytes');
  }
  return secret;
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest();
}

async function issueSession(client, userId, request) {
  const sessionId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + sessionLifetimeSeconds * 1000);
  const token = jwt.sign(
    { sub: userId, jti: sessionId },
    getJwtSecret(),
    {
      algorithm: 'HS256',
      expiresIn: sessionLifetimeSeconds,
      issuer,
      audience
    }
  );
  const rawIp = request.ip;
  const clientIp = rawIp && net.isIP(rawIp) ? rawIp : null;
  const userAgent = request.headers['user-agent'];

  await client.query(
    `INSERT INTO authentication_sessions
      (id, user_id, token_hash, user_agent, client_ip, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      sessionId,
      userId,
      hashToken(token),
      typeof userAgent === 'string' ? userAgent.slice(0, 512) : null,
      clientIp,
      expiresAt
    ]
  );

  return token;
}

async function authenticate(request, reply) {
  const header = request.headers.authorization;
  const match = typeof header === 'string' && /^Bearer ([^\s]+)$/i.exec(header);
  if (!match) {
    return reply.code(401).send({ error: 'Authentication required' });
  }

  let claims;
  try {
    claims = jwt.verify(match[1], getJwtSecret(), {
      algorithms: ['HS256'],
      issuer,
      audience,
      clockTolerance: 5
    });
  } catch (_) {
    return reply.code(401).send({ error: 'Invalid or expired access token' });
  }

  if (!claims || typeof claims !== 'object'
      || typeof claims.sub !== 'string' || !uuidPattern.test(claims.sub)
      || typeof claims.jti !== 'string' || !uuidPattern.test(claims.jti)) {
    return reply.code(401).send({ error: 'Invalid or expired access token' });
  }

  const tokenHash = hashToken(match[1]);
  request.authUser = await withUserTransaction(claims.sub, async (client) => {
    const account = await client.query(
      `SELECT u.id, u.email, u.full_name, u.status, u.university_id,
              un.name AS university_name,
              COALESCE(
                array_agg(ur.role_code ORDER BY ur.role_code)
                  FILTER (WHERE ur.revoked_at IS NULL),
                ARRAY[]::TEXT[]
              ) AS roles
       FROM users AS u
       LEFT JOIN user_roles AS ur ON ur.user_id = u.id
       LEFT JOIN universities AS un ON un.id = u.university_id
       WHERE u.id = $1 AND u.status = 'active' AND u.deleted_at IS NULL
       GROUP BY u.id, un.name`,
      [claims.sub]
    );
    if (!account.rowCount) {
      return null;
    }

    const session = await client.query(
      `SELECT id FROM authentication_sessions
       WHERE id = $1 AND user_id = $2 AND token_hash = $3
         AND revoked_at IS NULL AND expires_at > now()`,
      [claims.jti, claims.sub, tokenHash]
    );
    if (!session.rowCount) {
      return null;
    }

    await client.query(
      'UPDATE authentication_sessions SET last_used_at = now() WHERE id = $1',
      [claims.jti]
    );
    const row = account.rows[0];
    return {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      status: row.status,
      universityId: row.university_id || null,
      universityName: row.university_name || null,
      roles: row.roles,
      tokenHash
    };
  });

  if (!request.authUser) {
    return reply.code(401).send({ error: 'Invalid or expired access token' });
  }
}

function requireRole(...allowedRoles) {
  return async function authorizeRole(request, reply) {
    if (!allowedRoles.some((role) => request.authUser.roles.includes(role))) {
      return reply.code(403).send({ error: 'Insufficient permissions' });
    }
  };
}

function getSessionLifetimeSeconds() {
  return sessionLifetimeSeconds;
}

module.exports = {
  authenticate,
  getJwtSecret,
  getSessionLifetimeSeconds,
  hashToken,
  issueSession,
  requireRole
};
