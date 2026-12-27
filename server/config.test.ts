// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { resolveCorsOrigin, resolveSessionSecret } from './config';

describe('resolveSessionSecret', () => {
  it('uses a strong configured secret in production', () => {
    const secret = 'a-long-random-production-secret';
    expect(resolveSessionSecret('production', secret)).toEqual({ secret, ephemeral: false });
  });

  it.each([undefined, '', 'short', 'local-dev-session-secret', 'change-this-session-secret'])(
    'falls back to a random per-process secret in production for %j',
    (provided) => {
      const first = resolveSessionSecret('production', provided);
      const second = resolveSessionSecret('production', provided);
      expect(first.ephemeral).toBe(true);
      expect(first.secret).toHaveLength(64);
      expect(first.secret).not.toBe(second.secret);
    },
  );

  it('keeps the dev default outside production', () => {
    expect(resolveSessionSecret('development', undefined)).toEqual({
      secret: 'local-dev-session-secret',
      ephemeral: false,
    });
  });
});

describe('resolveCorsOrigin', () => {
  const allows = (origin: ReturnType<typeof resolveCorsOrigin>, url: string) =>
    origin instanceof RegExp && origin.test(url);

  it('is same-origin only in production when unset', () => {
    expect(resolveCorsOrigin('production', undefined)).toBe(false);
  });

  it('allows only local origins in development when unset', () => {
    const origin = resolveCorsOrigin('development', undefined);
    expect(allows(origin, 'http://localhost:5173')).toBe(true);
    expect(allows(origin, 'http://localhost.example.com')).toBe(false);
    expect(allows(origin, 'https://example.com')).toBe(false);
  });

  it('reads a comma-separated allow-list', () => {
    expect(resolveCorsOrigin('production', 'https://a.test, https://b.test'))
      .toEqual(['https://a.test', 'https://b.test']);
  });
});
