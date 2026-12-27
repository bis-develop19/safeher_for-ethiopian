'use strict';

const { withApiTransaction, withUserTransaction } = require('../config/database');
const { AppError } = require('../errors');
const { authenticate, requireRole } = require('../auth/session');

const universityCodePattern = '^[A-Z0-9_-]{2,20}$';
const countryCodePattern = '^[A-Z]{2}$';

const createUniversitySchema = {
  body: {
    type: 'object',
    additionalProperties: false,
    required: ['code', 'name', 'city', 'region'],
    properties: {
      code: { type: 'string', minLength: 2, maxLength: 20, pattern: universityCodePattern },
      name: { type: 'string', minLength: 1, maxLength: 200 },
      city: { type: 'string', minLength: 1, maxLength: 120 },
      region: { type: 'string', minLength: 1, maxLength: 120 },
      countryCode: { type: 'string', minLength: 2, maxLength: 2, pattern: countryCodePattern },
      description: { type: ['string', 'null'], maxLength: 2000 },
      contactEmail: { type: ['string', 'null'], maxLength: 254 },
      contactPhone: { type: ['string', 'null'], maxLength: 40 },
      websiteUrl: { type: ['string', 'null'], maxLength: 500 },
      status: { type: 'string', enum: ['active', 'inactive'] }
    }
  }
};

const updateUniversitySchema = {
  params: {
    type: 'object',
    additionalProperties: false,
    required: ['id'],
    properties: {
      id: { type: 'string', format: 'uuid' }
    }
  },
  body: {
    type: 'object',
    additionalProperties: false,
    minProperties: 1,
    properties: {
      code: { type: 'string', minLength: 2, maxLength: 20, pattern: universityCodePattern },
      name: { type: 'string', minLength: 1, maxLength: 200 },
      city: { type: 'string', minLength: 1, maxLength: 120 },
      region: { type: 'string', minLength: 1, maxLength: 120 },
      countryCode: { type: 'string', minLength: 2, maxLength: 2, pattern: countryCodePattern },
      description: { type: ['string', 'null'], maxLength: 2000 },
      contactEmail: { type: ['string', 'null'], maxLength: 254 },
      contactPhone: { type: ['string', 'null'], maxLength: 40 },
      websiteUrl: { type: ['string', 'null'], maxLength: 500 },
      status: { type: 'string', enum: ['active', 'inactive'] }
    }
  }
};

function publicUniversity(row) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    city: row.city,
    region: row.region,
    countryCode: row.country_code,
    description: row.description,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone,
    websiteUrl: row.website_url,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function validateOptionalEmail(email) {
  if (email === undefined || email === null || email === '') {
    return null;
  }
  const trimmed = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    throw new AppError(400, 'INVALID_EMAIL', 'Contact email must be a valid email address');
  }
  return trimmed;
}

function validateOptionalUrl(url) {
  if (url === undefined || url === null || url === '') {
    return null;
  }
  const trimmed = url.trim();
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new AppError(400, 'INVALID_URL', 'Website URL must be a valid http or https URL');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new AppError(400, 'INVALID_URL', 'Website URL must be a valid http or https URL');
  }
  return parsed.toString();
}

function cleanText(value, fieldLabel) {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new AppError(400, 'INVALID_UNIVERSITY', `${fieldLabel} is required`);
  }
  return trimmed;
}

async function registerUniversityRoutes(app) {
  // Public endpoint returning ONLY active universities (enforced by query AND RLS).
  app.get('/api/universities', async () => {
    const rows = await withApiTransaction(async (client) => {
      const result = await client.query(
        `SELECT id, code, name, city, region, country_code, description,
                contact_email, contact_phone, website_url, status, created_at, updated_at
         FROM universities
         WHERE status = 'active'
         ORDER BY name ASC`
      );
      return result.rows;
    });
    return { universities: rows.map(publicUniversity) };
  });

  // Main Admin endpoint returning all universities (active and inactive) for activation workflows.
  app.get('/api/admin/universities', {
    preHandler: [authenticate, requireRole('main_admin')]
  }, async (request) => {
    const rows = await withUserTransaction(request.authUser.id, async (client) => {
      const result = await client.query(
        `SELECT id, code, name, city, region, country_code, description,
                contact_email, contact_phone, website_url, status, created_at, updated_at
         FROM universities
         ORDER BY name ASC`
      );
      return result.rows;
    });
    return { universities: rows.map(publicUniversity) };
  });

  // Main Admin endpoint to create a university (active or inactive).
  app.post('/api/admin/universities', {
    preHandler: [authenticate, requireRole('main_admin')],
    schema: createUniversitySchema
  }, async (request, reply) => {
    const body = request.body;
    const code = body.code.trim().toUpperCase();
    const name = cleanText(body.name, 'University name');
    const city = cleanText(body.city, 'City');
    const region = cleanText(body.region, 'Region');
    const countryCode = (body.countryCode || 'ET').trim().toUpperCase();
    const contactEmail = validateOptionalEmail(body.contactEmail);
    const websiteUrl = validateOptionalUrl(body.websiteUrl);
    const status = body.status || 'active';

    try {
      const university = await withUserTransaction(request.authUser.id, async (client) => {
        const result = await client.query(
          `INSERT INTO universities
            (code, name, city, region, country_code, description,
             contact_email, contact_phone, website_url, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           RETURNING id, code, name, city, region, country_code, description,
                     contact_email, contact_phone, website_url, status, created_at, updated_at`,
          [
            code,
            name,
            city,
            region,
            countryCode,
            body.description ? body.description.trim() || null : null,
            contactEmail,
            body.contactPhone ? body.contactPhone.trim() || null : null,
            websiteUrl,
            status
          ]
        );
        return publicUniversity(result.rows[0]);
      });
      return reply.code(201).send({ university });
    } catch (error) {
      if (error.code === '23505') {
        throw new AppError(409, 'UNIVERSITY_CONFLICT', 'A university with this name or code already exists');
      }
      throw error;
    }
  });

  // Main Admin endpoint to update details or activate/deactivate a university.
  app.patch('/api/admin/universities/:id', {
    preHandler: [authenticate, requireRole('main_admin')],
    schema: updateUniversitySchema
  }, async (request) => {
    const body = request.body;
    const code = body.code === undefined ? null : body.code.trim().toUpperCase();
    const name = body.name === undefined ? null : cleanText(body.name, 'University name');
    const city = body.city === undefined ? null : cleanText(body.city, 'City');
    const region = body.region === undefined ? null : cleanText(body.region, 'Region');
    const countryCode = body.countryCode === undefined ? null : body.countryCode.trim().toUpperCase();
    const hasDescription = Object.hasOwn(body, 'description');
    const hasContactEmail = Object.hasOwn(body, 'contactEmail');
    const hasContactPhone = Object.hasOwn(body, 'contactPhone');
    const hasWebsiteUrl = Object.hasOwn(body, 'websiteUrl');
    const description = hasDescription && body.description ? body.description.trim() || null : null;
    const contactEmail = hasContactEmail ? validateOptionalEmail(body.contactEmail) : null;
    const contactPhone = hasContactPhone && body.contactPhone ? body.contactPhone.trim() || null : null;
    const websiteUrl = hasWebsiteUrl ? validateOptionalUrl(body.websiteUrl) : null;
    const status = body.status || null;

    try {
      const university = await withUserTransaction(request.authUser.id, async (client) => {
        const result = await client.query(
          `UPDATE universities
           SET code = COALESCE($2, code),
               name = COALESCE($3, name),
               city = COALESCE($4, city),
               region = COALESCE($5, region),
               country_code = COALESCE($6, country_code),
               description = CASE WHEN $7 THEN $8 ELSE description END,
               contact_email = CASE WHEN $9 THEN $10 ELSE contact_email END,
               contact_phone = CASE WHEN $11 THEN $12 ELSE contact_phone END,
               website_url = CASE WHEN $13 THEN $14 ELSE website_url END,
               status = COALESCE($15, status),
               updated_at = now()
           WHERE id = $1
           RETURNING id, code, name, city, region, country_code, description,
                     contact_email, contact_phone, website_url, status, created_at, updated_at`,
          [
            request.params.id,
            code,
            name,
            city,
            region,
            countryCode,
            hasDescription,
            description,
            hasContactEmail,
            contactEmail,
            hasContactPhone,
            contactPhone,
            hasWebsiteUrl,
            websiteUrl,
            status
          ]
        );
        if (!result.rowCount) {
          throw new AppError(404, 'UNIVERSITY_NOT_FOUND', 'University was not found');
        }
        return publicUniversity(result.rows[0]);
      });
      return { university };
    } catch (error) {
      if (error.code === '23505') {
        throw new AppError(409, 'UNIVERSITY_CONFLICT', 'A university with this name or code already exists');
      }
      throw error;
    }
  });
}

module.exports = { registerUniversityRoutes };
