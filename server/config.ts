import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(3200),
  SNIPPETS_DATABASE_PROVIDER: z.enum(['postgres']).default('postgres'),
  DATABASE_URL: z.string().trim().min(1).optional(),
  POSTGRES_HOST: z.string().default('localhost'),
  POSTGRES_PORT: z.coerce.number().int().positive().default(5432),
  POSTGRES_DB: z.string().default('snippets'),
  POSTGRES_USER: z.string().default('snippets'),
  POSTGRES_PASSWORD: z.string().default('snippets'),
  POSTGRES_SSL: z.enum(['true', 'false']).default('false'),
  CORS_ORIGIN: z.string().optional(),
  GOOGLE_AUTH_ENABLED: z.enum(['true', 'false']).default('false'),
  GOOGLE_CLIENT_ID: z.string().trim().optional(),
  SESSION_COOKIE_NAME: z.string().trim().min(1).default('snippets_session'),
  SESSION_COOKIE_SECRET: z.string().trim().optional(),
  ALLOW_ANONYMOUS_WRITES: z.enum(['true', 'false']).default('false'),
  WRITE_RATE_LIMIT_PER_MINUTE: z.coerce.number().int().min(0).default(30),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).optional(),
});

const DEV_SESSION_SECRET = 'local-dev-session-secret';
const KNOWN_DEFAULT_SECRETS = new Set([DEV_SESSION_SECRET, 'change-this-session-secret']);
const MIN_SECRET_LENGTH = 16;

export type SessionSecretResolution = { secret: string; ephemeral: boolean };

/**
 * In production a missing, too-short or well-known secret would let anyone forge
 * sessions, so fall back to a random per-process secret (sessions reset on restart)
 * instead of refusing to start. Outside production the dev default is fine.
 */
export const resolveSessionSecret = (
  nodeEnv: string,
  provided: string | undefined,
): SessionSecretResolution => {
  const value = provided?.trim() ?? '';
  if (nodeEnv === 'production') {
    const usable = value.length >= MIN_SECRET_LENGTH && !KNOWN_DEFAULT_SECRETS.has(value);
    return usable
      ? { secret: value, ephemeral: false }
      : { secret: randomBytes(32).toString('hex'), ephemeral: true };
  }
  if (value && value.length < MIN_SECRET_LENGTH) {
    throw new Error(`SESSION_COOKIE_SECRET must be at least ${MIN_SECRET_LENGTH} characters.`);
  }
  return { secret: value || DEV_SESSION_SECRET, ephemeral: false };
};

type ParsedEnv = z.infer<typeof envSchema>;

const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

export type CorsOrigin = string | string[] | RegExp | boolean;

export const resolveCorsOrigin = (nodeEnv: string, value: string | undefined): CorsOrigin => {
  const origins = (value ?? '').split(',').map((origin) => origin.trim()).filter(Boolean);

  if (origins.length === 0) return nodeEnv === 'production' ? false : LOCAL_ORIGIN;
  if (origins.includes('*')) return '*';
  return origins.length === 1 ? origins[0] : origins;
};

export type AppConfig = {
  apiPort: number;
  corsOrigin: CorsOrigin;
  nodeEnv: ParsedEnv['NODE_ENV'];
  /** Number of reverse-proxy hops to trust for X-Forwarded-For (0 = none). */
  trustProxyHops: number;
  /** Max write requests (POST/PUT/DELETE) per IP per minute; 0 disables. */
  writeRateLimitPerMinute: number;
  database: {
    provider: ParsedEnv['SNIPPETS_DATABASE_PROVIDER'];
    connectionString?: string;
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
    ssl: boolean;
  };
  auth: {
    google: {
      enabled: boolean;
      clientId?: string;
    };
    sessionCookie: {
      name: string;
      secret: string;
      /** True when the configured secret was unusable in production and a random one is in use. */
      secretIsEphemeral: boolean;
      secure: boolean;
    };
    /** Production opt-in to keep writes open when Google auth is off. */
    allowAnonymousWrites: boolean;
  };
};

export const getConfig = (): AppConfig => {
  const env = envSchema.parse(process.env);

  if (env.GOOGLE_AUTH_ENABLED === 'true' && !env.GOOGLE_CLIENT_ID) {
    throw new Error('GOOGLE_CLIENT_ID is required when GOOGLE_AUTH_ENABLED=true.');
  }

  const session = resolveSessionSecret(env.NODE_ENV, env.SESSION_COOKIE_SECRET);

  return {
    apiPort: env.API_PORT,
    trustProxyHops: env.TRUST_PROXY_HOPS ?? (env.NODE_ENV === 'production' ? 1 : 0),
    writeRateLimitPerMinute: env.WRITE_RATE_LIMIT_PER_MINUTE,
    corsOrigin: resolveCorsOrigin(env.NODE_ENV, env.CORS_ORIGIN),
    nodeEnv: env.NODE_ENV,
    database: {
      provider: env.SNIPPETS_DATABASE_PROVIDER,
      connectionString: env.DATABASE_URL,
      host: env.POSTGRES_HOST,
      port: env.POSTGRES_PORT,
      database: env.POSTGRES_DB,
      user: env.POSTGRES_USER,
      password: env.POSTGRES_PASSWORD,
      ssl: env.POSTGRES_SSL === 'true',
    },
    auth: {
      google: {
        enabled: env.GOOGLE_AUTH_ENABLED === 'true',
        clientId: env.GOOGLE_CLIENT_ID,
      },
      sessionCookie: {
        name: env.SESSION_COOKIE_NAME,
        secret: session.secret,
        secretIsEphemeral: session.ephemeral,
        secure: env.NODE_ENV === 'production',
      },
      allowAnonymousWrites: env.ALLOW_ANONYMOUS_WRITES === 'true',
    },
  };
};
