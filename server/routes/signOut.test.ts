// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../app';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('signing out', () => {
  it('clears the session cookie when the web client asks the real API to', async () => {
    // Loaded this way so the server's type check does not follow it into the browser code.
    const { logoutAuth } = await vi.importActual<{ logoutAuth: () => Promise<unknown> }>('../../src/utils/auth');
    vi.stubEnv('GOOGLE_AUTH_ENABLED', 'true');
    vi.stubEnv('GOOGLE_CLIENT_ID', 'test-client');
    // Logging out never touches the database, so the pool stays unconnected.
    const { app } = await buildApp();
    const cookies: string[] = [];
    // The client's own request, handed to the server without opening a port.
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      const response = await app.inject({
        method: init.method as 'POST',
        url: new URL(url).pathname,
        headers: init.headers as Record<string, string>,
        payload: init.body as string | undefined,
      });
      cookies.push(String(response.headers['set-cookie']));
      return new Response(response.body, { status: response.statusCode });
    });

    await expect(logoutAuth()).resolves.toEqual({ authEnabled: true, user: null });

    expect(cookies[0]).toMatch(/^snippets_session=;/);
    await app.close();
  });
});
