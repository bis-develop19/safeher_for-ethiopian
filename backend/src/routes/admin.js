'use strict';

const bcrypt = require('bcrypt');
const crypto = require('node:crypto');
const { withUserTransaction } = require('../config/database');
const { AppError } = require('../errors');
const { authenticate, requireRole } = require('../auth/session');

const newAccountFields = {
  email: { type: 'string', minLength: 3, maxLength: 254, format: 'email' },
  password: { type: 'string', minLength: 12, maxLength: 128 },
  fullName: { type: 'string', minLength: 1, maxLength: 160 }
};

const mentorSchema = {
  body: {
    type: 'object',
    additionalProperties: false,
    required: ['email', 'password', 'fullName'],
    properties: {
      ...newAccountFields,
      preferredLanguage: { type: 'string', enum: ['en', 'am', 'ti', 'om', 'so'] },
      expertise: { type: 'string', maxLength: 2000 },
      qualifications: { type: 'string', maxLength: 2000 },
      experienceYears: { type: 'integer', minimum: 0, maximum: 80 },
      availability: { type: 'string', maxLength: 2000 },
      bio: { type: 'string', maxLength: 5000 }
    }
  }
};

const universityAdminSchema = {
  body: {
    type: 'object',
    additionalProperties: false,
    required: ['email', 'password', 'fullName', 'universityId'],
    properties: {
      ...newAccountFields,
      universityId: { type: 'string', format: 'uuid' },
      jobTitle: { type: 'string', maxLength: 200 }
    }
  }
};

function validatePasswordSize(password) {
  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new AppError(400, 'INVALID_PASSWORD', 'Password must not exceed 72 UTF-8 bytes');
  }
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

async function registerAdminRoutes(app) {
  app.post('/api/admin/mentors', {
    preHandler: [authenticate, requireRole('main_admin')],
    schema: mentorSchema
  }, async (request, reply) => {
    validatePasswordSize(request.body.password);
    const userId = crypto.randomUUID();
    const email = normalizeEmail(request.body.email);
    const fullName = request.body.fullName.trim();
    if (!fullName) {
      throw new AppError(400, 'INVALID_NAME', 'Full name is required');
    }
    const passwordHash = await bcrypt.hash(request.body.password, 12);

    try {
      const mentor = await withUserTransaction(request.authUser.id, async (client) => {
        const user = await client.query(
          `INSERT INTO users (id, email, password_hash, full_name, preferred_language, status)
           VALUES ($1, $2, $3, $4, $5, 'active')
           RETURNING id, email, full_name, status`,
          [
            userId,
            email,
            passwordHash,
            fullName,
            request.body.preferredLanguage || 'en'
          ]
        );
        const role = await client.query(
          `INSERT INTO user_roles (user_id, role_id, role_code)
           SELECT $1, id, code FROM roles WHERE code = 'mentor'
           RETURNING user_id`,
          [userId]
        );
        if (!role.rowCount) {
          throw new Error('The required mentor role has not been seeded');
        }
        await client.query(
          `INSERT INTO mentors
            (user_id, expertise, qualifications, experience_years, availability, bio)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            userId,
            request.body.expertise || null,
            request.body.qualifications || null,
            request.body.experienceYears === undefined ? null : request.body.experienceYears,
            request.body.availability || null,
            request.body.bio || null
          ]
        );
        return {
          id: user.rows[0].id,
          email: user.rows[0].email,
          fullName: user.rows[0].full_name,
          status: user.rows[0].status,
          roles: ['mentor']
        };
      });
      return reply.code(201).send({ user: mentor });
    } catch (error) {
      if (error.code === '23505') {
        throw new AppError(409, 'EMAIL_ALREADY_REGISTERED', 'An account with this email already exists');
      }
      throw error;
    }
  });

  app.post('/api/admin/university-admins', {
    preHandler: [authenticate, requireRole('main_admin')],
    schema: universityAdminSchema
  }, async (request, reply) => {
    validatePasswordSize(request.body.password);
    const userId = crypto.randomUUID();
    const email = normalizeEmail(request.body.email);
    const fullName = request.body.fullName.trim();
    if (!fullName) {
      throw new AppError(400, 'INVALID_NAME', 'Full name is required');
    }
    const passwordHash = await bcrypt.hash(request.body.password, 12);

    try {
      const result = await withUserTransaction(request.authUser.id, async (client) => {
        const university = await client.query(
          `SELECT id FROM universities
           WHERE id = $1 AND status = 'active'`,
          [request.body.universityId]
        );
        if (!university.rowCount) {
          throw new AppError(404, 'UNIVERSITY_NOT_FOUND', 'Active university was not found');
        }

        const user = await client.query(
          `INSERT INTO users
            (id, email, password_hash, full_name, preferred_language, status, university_id)
           VALUES ($1, $2, $3, $4, 'en', 'active', $5)
           RETURNING id, email, full_name, status`,
          [userId, email, passwordHash, fullName, request.body.universityId]
        );
        const role = await client.query(
          `INSERT INTO user_roles (user_id, role_id, role_code, granted_by_user_id)
           SELECT $1, id, code, $2 FROM roles WHERE code = 'university_admin'
           RETURNING user_id`,
          [userId, request.authUser.id]
        );
        if (!role.rowCount) {
          throw new Error('The required university administrator role has not been seeded');
        }
        await client.query(
          `INSERT INTO admins (user_id, role_code, job_title)
           VALUES ($1, 'university_admin', $2)`,
          [userId, request.body.jobTitle || null]
        );
        await client.query(
          `INSERT INTO admin_assignments
            (admin_user_id, admin_role_code, university_id, assigned_by_user_id,
             assigner_role_code, status, activated_at)
           VALUES ($1, 'university_admin', $2, $3, 'main_admin', 'active', now())`,
          [userId, request.body.universityId, request.authUser.id]
        );
        return {
          id: user.rows[0].id,
          email: user.rows[0].email,
          fullName: user.rows[0].full_name,
          status: user.rows[0].status,
          roles: ['university_admin']
        };
      });
      return reply.code(201).send({ user: result });
    } catch (error) {
      if (error.code === '23505') {
        throw new AppError(409, 'ACCOUNT_CONFLICT', 'Email or university administrator assignment already exists');
      }
      throw error;
    }
  });
}

module.exports = { registerAdminRoutes };
