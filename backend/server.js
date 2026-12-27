'use strict';

require('dotenv').config();

const fastify = require('fastify');
const cors = require('@fastify/cors');
const helmet = require('@fastify/helmet');
const {
  checkDatabaseConnection,
  closeDatabase
} = require('./src/config/database');

const app = fastify({ logger: true });
const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
  : false;

app.register(cors, { origin: corsOrigins });
app.register(helmet);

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
  app.log.error({ err: error }, 'Unhandled request error');
  return reply.code(500).send({ error: 'Internal Server Error' });
});

app.addHook('onClose', closeDatabase);

async function start() {
  try {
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