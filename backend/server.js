'use strict';

require('dotenv').config();

const fastify = require('fastify');
const cors = require('@fastify/cors');
const helmet = require('@fastify/helmet');
const multipart = require('@fastify/multipart');
const rateLimit = require('@fastify/rate-limit');
const {
  checkDatabaseConnection,
  closeDatabase
} = require('./src/config/database');
const { registerRoutes } = require('./src/auth/routes');
const { registerProfileRoutes } = require('./src/routes/profiles');
const { registerAdminRoutes } = require('./src/routes/admin');
const { registerUniversityRoutes } = require('./src/routes/universities');
const { registerFileRoutes } = require('./src/routes/files');
const { AppError } = require('./src/errors');
const { getJwtSecret } = require('./src/auth/session');

const app = fastify({
  logger: true,
  bodyLimit: 1024 * 1024
});
const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim().replace(/\/+$/, '')).filter(Boolean)
  : false;

app.register(cors, { origin: corsOrigins });
app.register(helmet);
app.register(rateLimit, { max: 100, timeWindow: '15 minutes' });
app.register(multipart, {
  limits: {
    files: 1,
    fields: 10,
    fileSize: 10 * 1024 * 1024
  }
});
app.decorateRequest('authUser', null);

app.register(registerRoutes);
app.register(registerProfileRoutes);
app.register(registerAdminRoutes);
app.register(registerUniversityRoutes);
app.register(registerFileRoutes);

app.get('/api/health', async function healthCheck() {
  return { status: 'ok' };
});

app.get('/api/health/database', async function databaseHealthCheck(request, reply) {
  try {
    await checkDatabaseConnection();
    return { status: 'ok', database: 'connected' };
  } catch (error) {
    app.log.error({ err: error }, 'Database health check failed');
    return reply.code(503).send({ status: 'error', database: 'unavailable' });
  }
});

app.setErrorHandler(function handleError(error, request, reply) {
  if (error instanceof AppError) {
    return reply.code(error.statusCode).send({
      error: error.message,
      code: error.code
    });
  }
  if (error.validation) {
    return reply.code(400).send({ error: 'Invalid request' });
  }
  if (error.statusCode === 413) {
    return reply.code(413).send({ error: 'Request exceeds the allowed size' });
  }
  if (error.statusCode === 415) {
    return reply.code(415).send({ error: 'Unsupported request content type' });
  }
  if (Number.isInteger(error.statusCode)
      && error.statusCode >= 400 && error.statusCode < 500) {
    return reply.code(error.statusCode).send({
      error: error.statusCode === 429 ? 'Too many requests' : 'Invalid request'
    });
  }

  app.log.error(
    { errorCode: error.code || error.name || 'UNKNOWN_ERROR' },
    'Unhandled request error'
  );
  return reply.code(500).send({ error: 'Internal Server Error' });
});

app.addHook('onClose', closeDatabase);

async function start() {
  try {
    getJwtSecret();
    const port = Number(process.env.PORT || 3000);
    const host = process.env.HOST || '0.0.0.0';

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('PORT must be an integer between 1 and 65535');
    }

    await app.listen({ port, host });
  } catch (error) {
    app.log.error(error);
    process.exitCode = 1;
  }
}

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  app.log.info({ signal }, 'Shutting down server');

  try {
    await app.close();
  } catch (error) {
    app.log.error(error, 'Server shutdown failed');
    process.exitCode = 1;
  }
}

if (require.main === module) {
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  start();
}

module.exports = app;