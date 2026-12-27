'use strict';

const crypto = require('node:crypto');
const path = require('node:path');
const { Readable } = require('node:stream');
const { getPool, withUserTransaction } = require('../config/database');
const { configureCloudinary } = require('../config/cloudinary');
const { AppError } = require('../errors');
const { authenticate } = require('../auth/session');

const maxFileBytes = 10 * 1024 * 1024;
const allowedContentTypes = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp'
]);

function detectType(buffer) {
  if (buffer.length >= 8
      && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return { contentType: 'image/png', resourceType: 'image' };
  }
  if (buffer.length >= 3
      && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { contentType: 'image/jpeg', resourceType: 'image' };
  }
  if (buffer.length >= 12
      && buffer.toString('ascii', 0, 4) === 'RIFF'
      && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return { contentType: 'image/webp', resourceType: 'image' };
  }
  if (buffer.length >= 5 && buffer.toString('ascii', 0, 5) === '%PDF-') {
    return { contentType: 'application/pdf', resourceType: 'raw' };
  }
  return null;
}

function upload(buffer, options, cloudinary) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) {
        reject(error);
      } else if (!result) {
        reject(new Error('Cloudinary returned an empty upload result'));
      } else {
        resolve(result);
      }
    });
    Readable.from(buffer).pipe(stream);
  });
}

function destroy(publicId, resourceType, cloudinary) {
  return cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    type: 'authenticated',
    invalidate: true
  });
}

function safeFilename(filename) {
  return path.basename((filename || 'upload').replace(/\\/g, '/'))
    .replace(/[\r\n"]/g, '_')
    .slice(0, 255);
}

async function registerFileRoutes(app) {
  const cloudinary = configureCloudinary();

  app.post('/api/files/profile', {
    preHandler: authenticate,
    config: { rateLimit: { max: 10, timeWindow: '15 minutes' } }
  }, async (request, reply) => {
    return uploadFile(request, reply, cloudinary, 'profile');
  });

  app.post('/api/files/documents', {
    preHandler: authenticate,
    config: { rateLimit: { max: 10, timeWindow: '15 minutes' } }
  }, async (request, reply) => {
    return uploadFile(request, reply, cloudinary, 'documents');
  });

  app.get('/api/files/:id/download', {
    preHandler: authenticate,
    schema: {
      params: {
        type: 'object',
        required: ['id'],
        properties: { id: { type: 'string', format: 'uuid' } }
      }
    }
  }, async (request) => {
    const result = await withUserTransaction(request.authUser.id, async (client) => {
      return client.query(
        `SELECT owner_user_id, storage_provider, object_key, original_filename, content_type
         FROM file_metadata WHERE id = $1`,
        [request.params.id]
      );
    });
    if (!result.rowCount) {
      throw new AppError(404, 'FILE_NOT_FOUND', 'File was not found');
    }
    const file = result.rows[0];
    if (file.storage_provider !== 'cloudinary') {
      throw new AppError(404, 'FILE_NOT_FOUND', 'File was not found');
    }

    const resourceType = file.content_type.startsWith('image/') ? 'image' : 'raw';
    const extension = path.extname(file.original_filename).slice(1)
      || file.content_type.split('/')[1];
    const expiresAt = Math.floor(Date.now() / 1000) + 5 * 60;
    const url = cloudinary.utils.private_download_url(file.object_key, extension, {
      resource_type: resourceType,
      type: 'authenticated',
      expires_at: expiresAt
    });
    return { url, expiresAt };
  });
}

async function uploadFile(request, reply, cloudinary, category) {
  const part = await request.file();
  if (!part) {
    throw new AppError(400, 'FILE_REQUIRED', 'Provide one file to upload');
  }

  let buffer;
  try {
    buffer = await part.toBuffer();
  } catch (error) {
    if (error.code === 'FST_REQ_FILE_TOO_LARGE') {
      throw new AppError(413, 'FILE_TOO_LARGE', 'File exceeds the 10 MB limit');
    }
    throw error;
  }
  if (part.file.truncated || buffer.length > maxFileBytes) {
    throw new AppError(413, 'FILE_TOO_LARGE', 'File exceeds the 10 MB limit');
  }

  const detected = detectType(buffer);
  if (!detected || !allowedContentTypes.has(detected.contentType)
      || part.mimetype !== detected.contentType
      || (category === 'profile' && detected.resourceType !== 'image')) {
    throw new AppError(415, 'UNSUPPORTED_FILE_TYPE', 'Only valid PDF, JPEG, PNG, and WebP files are accepted');
  }

  const publicId = 'safeher/' + request.authUser.id + '/' + crypto.randomUUID();
  let uploaded;
  try {
    uploaded = await upload(buffer, {
      public_id: publicId,
      resource_type: detected.resourceType,
      type: 'authenticated',
      access_mode: 'authenticated',
      overwrite: false,
      unique_filename: false,
      use_filename: false,
      context: { category }
    }, cloudinary);
  } catch (error) {
    request.log.error({ provider: 'cloudinary', code: error.http_code || error.name }, 'File upload failed');
    throw new AppError(502, 'FILE_UPLOAD_FAILED', 'File storage is temporarily unavailable');
  }

  const filename = safeFilename(part.filename);
  const digest = crypto.createHash('sha256').update(buffer).digest();
  try {
    const result = await withUserTransaction(request.authUser.id, async (client) => {
      const inserted = await client.query(
        `INSERT INTO file_metadata
          (owner_user_id, storage_provider, object_key, storage_url, original_filename,
           content_type, file_size_bytes, sha256, visibility)
         VALUES ($1, 'cloudinary', $2, $3, $4, $5, $6, $7, 'private')
         RETURNING id, storage_url, object_key, original_filename, content_type,
                   file_size_bytes, created_at`,
        [
          request.authUser.id,
          uploaded.public_id,
          uploaded.secure_url,
          filename,
          detected.contentType,
          buffer.length,
          digest
        ]
      );
      if (category === 'profile') {
        const linked = await client.query(
          `UPDATE users SET profile_file_id = $2, updated_at = now()
           WHERE id = $1 RETURNING id`,
          [request.authUser.id, inserted.rows[0].id]
        );
        if (!linked.rowCount) {
          throw new AppError(404, 'USER_NOT_FOUND', 'User profile was not found');
        }
      }
      return inserted;
    });
    const file = result.rows[0];
    return reply.code(201).send({
      file: {
        id: file.id,
        url: file.storage_url,
        identifier: file.object_key,
        filename: file.original_filename,
        contentType: file.content_type,
        size: Number(file.file_size_bytes),
        createdAt: file.created_at
      }
    });
  } catch (error) {
    try {
      await destroy(uploaded.public_id, detected.resourceType, cloudinary);
    } catch (cleanupError) {
      request.log.error(
        { provider: 'cloudinary', code: cleanupError.http_code || cleanupError.name },
        'Orphaned upload cleanup failed'
      );
    }
    throw error;
  }
}

module.exports = { detectType, registerFileRoutes };
