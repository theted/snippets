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
import { createPostgresSnippetStore } from './database/postgresSnippetStore';
import { registerAuthRoutes } from './routes/auth';
import { registerSnippetRoutes } from './routes/snippets';
import { registerWriteRateLimit } from './rateLimit';
import { registerStatusRoute } from './routes/status';

export async function buildApp() {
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
    trustProxy: config.trustProxyHops > 0 ? config.trustProxyHops : false,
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
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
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

  app.decorateRequest('authUser', null);

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      reply.status(400).send({
        errors: [error.issues[0]?.message ?? 'Invalid request.'],
      });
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
}
