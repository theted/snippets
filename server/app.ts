import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import Fastify from 'fastify';
import { ZodError } from 'zod';
import { createGoogleAuthService } from './auth/google';
import { createRequireUser } from './auth/session';
import { SnippetCache } from './cache/snippetCache';
import { createPostgresAuthStore } from './database/postgresAuthStore';
import { createPostgresPool } from './database/postgresPool';
import { createDrizzleDb } from './database/db';
import { getConfig } from './config';
import { proxyTrust } from './proxyTrust';
import { createPostgresSnippetStore } from './database/postgresSnippetStore';
import { TagsUnavailableError } from './database/snippetStore';
import { registerAuthRoutes } from './routes/auth';
import { registerSnippetRoutes } from './routes/snippets';
import { registerWriteRateLimit } from './rateLimit';
import { registerStatusRoute } from './routes/status';

export const buildApp = async () => {
  const config = getConfig();
  const postgresPool = createPostgresPool(config.database);
  const db = createDrizzleDb(postgresPool);
  const store = createPostgresSnippetStore(db);
  const cache = new SnippetCache();
  const authStore = createPostgresAuthStore(db);
  const googleAuthService = config.auth.google.enabled && config.auth.google.clientId
    ? createGoogleAuthService(config.auth.google.clientId, authStore)
    : undefined;
  const app = Fastify({
    logger: true,
    trustProxy: proxyTrust(config.trustProxyHops),
  });

  registerWriteRateLimit(app, config.writeRateLimitPerMinute);

  if (config.auth.sessionCookie.secretIsEphemeral) {
    app.log.error(
      'SESSION_COOKIE_SECRET is missing, too short or a known default: using a random per-process secret. '
      + 'Sessions will be invalidated on every restart. Set SESSION_COOKIE_SECRET (e.g. `openssl rand -hex 32`).',
    );
  }

  await app.register(cookie, {
    secret: config.auth.sessionCookie.secret,
  });

  await app.register(cors, {
    origin: config.corsOrigin,
    credentials: config.corsOrigin !== '*',
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    exposedHeaders: ['X-Total-Count', 'X-Next-Cursor'],
  });

  if (!googleAuthService) {
    if (config.nodeEnv === 'production' && !config.auth.allowAnonymousWrites) {
      app.log.error(
        'Google auth is NOT enabled in production: write endpoints return 503 "auth not configured". '
        + 'Set GOOGLE_AUTH_ENABLED=true and GOOGLE_CLIENT_ID, or ALLOW_ANONYMOUS_WRITES=true to allow open writes.',
      );
    } else {
      app.log.warn('Google auth is disabled: anyone can create, edit and delete snippets.');
    }
  }

  // The API only accepts JSON bodies.
  app.removeContentTypeParser('text/plain');

  app.decorateRequest('authUser', null);

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      reply.status(400).send({
        errors: [error.issues[0]?.message ?? 'Invalid request.'],
      });
      return;
    }

    if (error instanceof TagsUnavailableError) {
      app.log.error('A snippet with tags was refused: apply db/migrations/007_create_snippet_tags.sql.');
      reply.status(503).send({ errors: [error.message] });
      return;
    }

    // Fastify's own client errors (bad JSON, unsupported type, body too large) keep their status.
    const { statusCode, message } = error as { statusCode?: number; message: string };
    if (statusCode && statusCode >= 400 && statusCode < 500) {
      reply.status(statusCode).send({ errors: [message] });
      return;
    }

    app.log.error(error);
    reply.status(500).send({
      errors: ['Internal server error.'],
    });
  });

  await registerAuthRoutes(app, config, googleAuthService);
  await registerSnippetRoutes(app, store, cache, createRequireUser(config, googleAuthService));
  await registerStatusRoute(app, store, cache);

  app.addHook('onClose', async () => {
    await postgresPool.end();
  });

  return {
    app,
    config,
  };
};
