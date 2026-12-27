'use strict';

const { withUserTransaction } = require('../config/database');
const { AppError } = require('../errors');
const { authenticate, requireRole } = require('../auth/session');

const profileSchema = {
  body: {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      fullName: { type: 'string', minLength: 1, maxLength: 160 },
      preferredLanguage: { type: 'string', enum: ['en', 'am', 'ti', 'om', 'so'] }
    }
  }
};

const mentorProfileSchema = {
  body: {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      expertise: { type: ['string', 'null'], maxLength: 2000 },
      qualifications: { type: ['string', 'null'], maxLength: 2000 },
      experienceYears: { type: ['integer', 'null'], minimum: 0, maximum: 80 },
      availability: { type: ['string', 'null'], maxLength: 2000 },
      bio: { type: ['string', 'null'], maxLength: 5000 }
    }
  }
};

async function registerProfileRoutes(app) {
  app.get('/api/users/me', { preHandler: authenticate }, async (request) => {
    return withUserTransaction(request.authUser.id, async (client) => {
      const result = await client.query(
        `SELECT u.id, u.email, u.full_name, u.preferred_language, u.status,
                u.profile_file_id, u.university_id, un.name AS university_name, u.created_at
         FROM users AS u
         LEFT JOIN universities AS un ON un.id = u.university_id
         WHERE u.id = $1`,
        [request.authUser.id]
      );
      if (!result.rowCount) {
        throw new AppError(404, 'USER_NOT_FOUND', 'User profile was not found');
      }
      const user = result.rows[0];
      return {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.full_name,
          preferredLanguage: user.preferred_language,
          status: user.status,
          profileFileId: user.profile_file_id,
          universityId: user.university_id || null,
          universityName: user.university_name || null,
          createdAt: user.created_at,
          roles: request.authUser.roles
        }
      };
    });
  });

  app.patch('/api/users/me', {
    preHandler: authenticate,
    schema: profileSchema
  }, async (request) => {
    const fullName = request.body.fullName === undefined
      ? undefined
      : request.body.fullName.trim();
    if (fullName === '') {
      throw new AppError(400, 'INVALID_NAME', 'Full name is required');
    }

    return withUserTransaction(request.authUser.id, async (client) => {
      const result = await client.query(
        `UPDATE users
         SET full_name = COALESCE($2, full_name),
             preferred_language = COALESCE($3, preferred_language),
             updated_at = now()
         WHERE id = $1
         RETURNING id, email, full_name, preferred_language, status`,
        [
          request.authUser.id,
          fullName === undefined ? null : fullName,
          request.body.preferredLanguage || null
        ]
      );
      if (!result.rowCount) {
        throw new AppError(404, 'USER_NOT_FOUND', 'User profile was not found');
      }
      const user = result.rows[0];
      return {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.full_name,
          preferredLanguage: user.preferred_language,
          status: user.status,
          universityId: request.authUser.universityId,
          universityName: request.authUser.universityName,
          roles: request.authUser.roles
        }
      };
    });
  });

  app.get('/api/mentors/me', {
    preHandler: [authenticate, requireRole('mentor')]
  }, async (request) => {
    return withUserTransaction(request.authUser.id, async (client) => {
      const result = await client.query(
        `SELECT expertise, qualifications, experience_years, availability, bio
         FROM mentors WHERE user_id = $1`,
        [request.authUser.id]
      );
      if (!result.rowCount) {
        throw new AppError(404, 'MENTOR_NOT_FOUND', 'Mentor profile was not found');
      }
      const mentor = result.rows[0];
      return {
        mentor: {
          expertise: mentor.expertise,
          qualifications: mentor.qualifications,
          experienceYears: mentor.experience_years,
          availability: mentor.availability,
          bio: mentor.bio
        }
      };
    });
  });

  app.patch('/api/mentors/me', {
    preHandler: [authenticate, requireRole('mentor')],
    schema: mentorProfileSchema
  }, async (request) => {
    const fields = request.body;
    return withUserTransaction(request.authUser.id, async (client) => {
      const result = await client.query(
        `UPDATE mentors
         SET expertise = COALESCE($2, expertise),
             qualifications = COALESCE($3, qualifications),
             experience_years = COALESCE($4, experience_years),
             availability = COALESCE($5, availability),
             bio = COALESCE($6, bio),
             updated_at = now()
         WHERE user_id = $1
         RETURNING expertise, qualifications, experience_years, availability, bio`,
        [
          request.authUser.id,
          fields.expertise === undefined ? null : fields.expertise,
          fields.qualifications === undefined ? null : fields.qualifications,
          fields.experienceYears === undefined ? null : fields.experienceYears,
          fields.availability === undefined ? null : fields.availability,
          fields.bio === undefined ? null : fields.bio
        ]
      );
      if (!result.rowCount) {
        throw new AppError(404, 'MENTOR_NOT_FOUND', 'Mentor profile was not found');
      }
      const mentor = result.rows[0];
      return {
        mentor: {
          expertise: mentor.expertise,
          qualifications: mentor.qualifications,
          experienceYears: mentor.experience_years,
          availability: mentor.availability,
          bio: mentor.bio
        }
      };
    });
  });
}

module.exports = { registerProfileRoutes };
