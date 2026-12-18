// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { resolveSessionSecret } from './config';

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
