import { FastifyInstance } from 'fastify';

const WRITE_METHODS = new Set(['POST', 'PUT', 'DELETE']);
const WINDOW_MS = 60_000;
const PRUNE_THRESHOLD = 5_000;

type Bucket = { tokens: number; updatedAt: number };

/**
 * Tiny per-IP token bucket: `perMinute` tokens, refilled continuously.
 * Returns the seconds to wait when limited, otherwise 0.
 */
export const createTokenBucketLimiter = (perMinute: number, now: () => number = Date.now) => {
  const buckets = new Map<string, Bucket>();

  const prune = (time: number) => {
    for (const [key, bucket] of buckets) {
      if (time - bucket.updatedAt > WINDOW_MS) buckets.delete(key);
    }
  };

  return (key: string): number => {
    const time = now();
    if (buckets.size > PRUNE_THRESHOLD) prune(time);

    const bucket = buckets.get(key) ?? { tokens: perMinute, updatedAt: time };
    bucket.tokens = Math.min(perMinute, bucket.tokens + ((time - bucket.updatedAt) / WINDOW_MS) * perMinute);
    bucket.updatedAt = time;
    buckets.set(key, bucket);

    if (bucket.tokens >= 1) {
      bucket.tokens -= 1;
      return 0;
    }
    return Math.ceil(((1 - bucket.tokens) / perMinute) * (WINDOW_MS / 1000));
  };
};

/** Rate-limits POST/PUT/DELETE per client IP (429). `perMinute <= 0` disables. */
export const registerWriteRateLimit = (
  app: FastifyInstance,
  perMinute: number,
  now?: () => number,
) => {
  if (perMinute <= 0) return;
  const check = createTokenBucketLimiter(perMinute, now);

  app.addHook('onRequest', async (request, reply) => {
    if (!WRITE_METHODS.has(request.method)) return;
    const retryAfter = check(request.ip);
    if (retryAfter > 0) {
      reply.header('Retry-After', retryAfter);
      await reply.status(429).send({ errors: ['Too many requests. Please slow down.'] });
    }
  });
};
