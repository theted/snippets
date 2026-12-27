// @vitest-environment node
import cookie from '@fastify/cookie';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import { SNIPPET_LIMITS, type AuthUser, type CreateSnippet, type Snippet, type UserId } from '../../src/types';
import type { GoogleAuthService } from '../auth/google';
import { createRequireUser, createSessionValue } from '../auth/session';
import { SnippetCache } from '../cache/snippetCache';
import type { AppConfig } from '../config';
import type { SnippetStore } from '../database/snippetStore';
import { registerSnippetRoutes } from './snippets';

const config = {
  auth: {
    google: { enabled: true, clientId: 'test-client' },
    sessionCookie: { name: 'snippets_session', secret: 'test-secret-at-least-16', secure: false },
  },
} as AppConfig;

const alice: AuthUser = { id: 1, email: 'alice@example.com', displayName: 'Alice' };
const bob: AuthUser = { id: 2, email: 'bob@example.com', displayName: 'Bob' };
const usersById = new Map([alice, bob].map((user) => [user.id, user]));

const input: CreateSnippet = { title: 'Title', content: 'code', description: '', language: 'javascript' };

const createMemoryStore = (initial: Snippet[]): SnippetStore => {
  const rows = new Map(initial.map((snippet) => [snippet.id, snippet]));
  let nextId = 100;

  return {
    listSnippets: async () => [...rows.values()],
    getSnippet: async (id) => rows.get(id) ?? null,
    createSnippet: async (data, ownerId: UserId | null) => {
      const snippet = { ...data, id: nextId++, ...(ownerId !== null && { userId: ownerId }) };
      rows.set(snippet.id, snippet);
      return snippet;
    },
    updateSnippet: async (id, data) => {
      const existing = rows.get(id);
      if (!existing) return null;
      const snippet = { ...existing, ...data };
      rows.set(id, snippet);
      return snippet;
    },
    deleteSnippet: async (id) => rows.delete(id),
    getStats: async () => ({ totalSnippets: 0, totalLanguages: 0, totalLines: 0, totalBytes: 0, topLanguages: [] }),
    close: async () => {},
  };
};

const googleAuthService = {
  findUserById: async (id: UserId) => usersById.get(id) ?? null,
} as GoogleAuthService;

const buildTestApp = async (authService?: GoogleAuthService) => {
  const store = createMemoryStore([
    { id: 1, ...input, userId: alice.id },
    { id: 2, ...input },
  ]);
  const app = Fastify();
  await app.register(cookie, { secret: config.auth.sessionCookie.secret });
  app.decorateRequest('authUser', null);
  await registerSnippetRoutes(app, store, new SnippetCache(), createRequireUser(config, authService));

  const sessionFor = (user: AuthUser) => ({
    [config.auth.sessionCookie.name]: app.signCookie(createSessionValue(user.id)),
  });

  return { app, store, sessionFor };
};

describe('snippet write routes with auth enabled', () => {
  it('rejects anonymous create, update and delete with 401', async () => {
    const { app } = await buildTestApp(googleAuthService);

    const responses = await Promise.all([
      app.inject({ method: 'POST', url: '/snippets', payload: input }),
      app.inject({ method: 'PUT', url: '/snippets/1', payload: input }),
      app.inject({ method: 'DELETE', url: '/snippets/1' }),
    ]);

    expect(responses.map((response) => response.statusCode)).toEqual([401, 401, 401]);
  });

  it('rejects a forged session cookie', async () => {
    const { app } = await buildTestApp(googleAuthService);

    const response = await app.inject({
      method: 'DELETE',
      url: '/snippets/1',
      cookies: { [config.auth.sessionCookie.name]: JSON.stringify({ userId: alice.id }) },
    });

    expect(response.statusCode).toBe(401);
  });

  it('still allows anonymous reads', async () => {
    const { app } = await buildTestApp(googleAuthService);

    const response = await app.inject({ method: 'GET', url: '/snippets/1' });

    expect(response.statusCode).toBe(200);
  });

  it('stamps the signed-in user as owner on create', async () => {
    const { app, sessionFor } = await buildTestApp(googleAuthService);

    const response = await app.inject({ method: 'POST', url: '/snippets', payload: input, cookies: sessionFor(bob) });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({ userId: bob.id });
  });

  it('lets the owner update and delete their snippet', async () => {
    const { app, store, sessionFor } = await buildTestApp(googleAuthService);

    const updated = await app.inject({
      method: 'PUT', url: '/snippets/1', payload: { ...input, title: 'New' }, cookies: sessionFor(alice),
    });
    const deleted = await app.inject({ method: 'DELETE', url: '/snippets/1', cookies: sessionFor(alice) });

    expect(updated.statusCode).toBe(200);
    expect(updated.json()).toMatchObject({ title: 'New', userId: alice.id });
    expect(deleted.statusCode).toBe(204);
    expect(await store.getSnippet(1)).toBeNull();
  });

  it("forbids changing someone else's snippet", async () => {
    const { app, store, sessionFor } = await buildTestApp(googleAuthService);

    const updated = await app.inject({ method: 'PUT', url: '/snippets/1', payload: input, cookies: sessionFor(bob) });
    const deleted = await app.inject({ method: 'DELETE', url: '/snippets/1', cookies: sessionFor(bob) });

    expect(updated.statusCode).toBe(403);
    expect(deleted.statusCode).toBe(403);
    expect(await store.getSnippet(1)).not.toBeNull();
  });

  it('forbids changing snippets that have no owner', async () => {
    const { app, sessionFor } = await buildTestApp(googleAuthService);

    const response = await app.inject({ method: 'DELETE', url: '/snippets/2', cookies: sessionFor(alice) });

    expect(response.statusCode).toBe(403);
  });

  it('returns 404 for a missing snippet', async () => {
    const { app, sessionFor } = await buildTestApp(googleAuthService);

    const response = await app.inject({ method: 'DELETE', url: '/snippets/999', cookies: sessionFor(alice) });

    expect(response.statusCode).toBe(404);
  });
});

describe('snippet write routes with auth disabled', () => {
  it('keeps writes open and ownerless', async () => {
    const { app } = await buildTestApp();

    const created = await app.inject({ method: 'POST', url: '/snippets', payload: input });
    const deleted = await app.inject({ method: 'DELETE', url: '/snippets/1' });

    expect(created.statusCode).toBe(201);
    expect(created.json()).not.toHaveProperty('userId');
    expect(deleted.statusCode).toBe(204);
  });
});

describe('GET /snippets cache', () => {
  it('keys the unfiltered cache by _order so asc and desc differ', async () => {
    const rows: Snippet[] = [{ id: 1, ...input }, { id: 2, ...input }];
    const store: SnippetStore = {
      ...createMemoryStore(rows),
      listSnippets: async ({ order = 'desc' } = {}) => (order === 'asc' ? [...rows] : [...rows].reverse()),
    };
    const app = Fastify();
    await registerSnippetRoutes(app, store, new SnippetCache(), createRequireUser(config, undefined));

    const ids = async (url: string) => (await app.inject({ method: 'GET', url })).json().map((s: Snippet) => s.id);

    expect(await ids('/snippets?_sort=id&_order=asc')).toEqual([1, 2]);
    expect(await ids('/snippets?_sort=id&_order=desc')).toEqual([2, 1]);
    expect(await ids('/snippets?_sort=id&_order=asc')).toEqual([1, 2]);
  });
});

describe('snippet field limits', () => {
  it('rejects over-long fields with 400', async () => {
    const { app } = await buildTestApp();
    // Mirror the ZodError -> 400 mapping from server/app.ts.
    app.setErrorHandler((error, _request, reply) => {
      reply.status(error instanceof ZodError ? 400 : 500).send({ errors: ['invalid'] });
    });
    const post = (payload: object) => app.inject({ method: 'POST', url: '/snippets', payload });

    const responses = await Promise.all([
      post({ ...input, title: 'x'.repeat(SNIPPET_LIMITS.title + 1) }),
      post({ ...input, description: 'x'.repeat(SNIPPET_LIMITS.description + 1) }),
      post({ ...input, language: 'x'.repeat(SNIPPET_LIMITS.language + 1) }),
      post({ ...input, content: 'x'.repeat(SNIPPET_LIMITS.content + 1) }),
    ]);

    expect(responses.map((r) => r.statusCode)).toEqual([400, 400, 400, 400]);
  });

  it('accepts fields exactly at the limit', async () => {
    const { app } = await buildTestApp();
    const response = await app.inject({
      method: 'POST',
      url: '/snippets',
      payload: { ...input, title: 'x'.repeat(SNIPPET_LIMITS.title), content: 'x'.repeat(SNIPPET_LIMITS.content) },
    });
    expect(response.statusCode).toBe(201);
  });
});

describe('auth failing closed in production', () => {
  const prod = (allowAnonymousWrites: boolean) =>
    ({ ...config, nodeEnv: 'production', auth: { ...config.auth, allowAnonymousWrites } }) as AppConfig;

  const build = async (cfg: AppConfig) => {
    const app = Fastify();
    await registerSnippetRoutes(app, createMemoryStore([{ id: 1, ...input }]), new SnippetCache(), createRequireUser(cfg, undefined));
    return app;
  };

  it('returns 503 for writes but still serves reads', async () => {
    const app = await build(prod(false));

    const writes = await Promise.all([
      app.inject({ method: 'POST', url: '/snippets', payload: input }),
      app.inject({ method: 'PUT', url: '/snippets/1', payload: input }),
      app.inject({ method: 'DELETE', url: '/snippets/1' }),
    ]);
    const read = await app.inject({ method: 'GET', url: '/snippets' });

    expect(writes.map((r) => r.statusCode)).toEqual([503, 503, 503]);
    expect(writes[0].json()).toEqual({ errors: ['auth not configured'] });
    expect(read.statusCode).toBe(200);
  });

  it('allows writes with ALLOW_ANONYMOUS_WRITES', async () => {
    const app = await build(prod(true));
    const response = await app.inject({ method: 'POST', url: '/snippets', payload: input });
    expect(response.statusCode).toBe(201);
  });
});

describe('session and input limits', () => {
  const week = 7 * 24 * 60 * 60 * 1000;

  it.each([
    ['has expired', createSessionValue(alice.id, Date.now() - week - 1000)],
    ['is incomplete', JSON.stringify({ userId: alice.id })],
  ])('rejects a signed session that %s', async (_label, value) => {
    const { app } = await buildTestApp(googleAuthService);

    const response = await app.inject({
      method: 'DELETE',
      url: '/snippets/1',
      cookies: { [config.auth.sessionCookie.name]: app.signCookie(value) },
    });

    expect(response.statusCode).toBe(401);
  });

  it.each([
    `/snippets?q=${'a'.repeat(201)}`,
    '/snippets?q=a%00b',
    '/snippets/1e30',
  ])('answers 400 to %s', async (url) => {
    const { app } = await buildTestApp(googleAuthService);
    app.setErrorHandler((error, _request, reply) => reply.status(error instanceof ZodError ? 400 : 500).send({}));

    expect((await app.inject({ method: 'GET', url })).statusCode).toBe(400);
  });
});
