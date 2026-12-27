// @vitest-environment node
import cookie from '@fastify/cookie';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import type { GoogleAuthService } from '../auth/google';
import type { AppConfig } from '../config';
import { AccountConflictError } from '../database/authStore';
import { registerAuthRoutes } from './auth';

describe('a Google account that does not match the one on record', () => {
  const config = {
    auth: {
      google: { enabled: true, clientId: 'test-client' },
      sessionCookie: { name: 'snippets_session', secret: 'test-secret-at-least-16', secure: false },
    },
  } as AppConfig;

  const service = {
    verifyGoogleCredential: async () => ({ subject: 'new', email: 'someone@example.com', displayName: 'Someone' }),
    upsertGoogleUser: async () => { throw new AccountConflictError(); },
  } as unknown as GoogleAuthService;

  it('is logged without the address and answered without confirming an account', async () => {
    const lines: string[] = [];
    const app = Fastify({ logger: { level: 'warn', stream: { write: (line: string) => { lines.push(line); } } } });
    await app.register(cookie, { secret: config.auth.sessionCookie.secret });
    await registerAuthRoutes(app, config, service);

    const response = await app.inject({ method: 'POST', url: '/auth/google', payload: { credential: 'token' } });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({
      errors: ['Google sign-in did not work. Try again, or contact the site owner if it keeps failing.'],
    });
    expect(lines.join('')).toMatch(/does not match the one on record/);
    expect(lines.join('')).not.toContain('someone@example.com');
  });
});
