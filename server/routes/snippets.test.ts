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
import type { ListSnippetsOptions, SnippetStore } from '../database/snippetStore';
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
    countSnippets: async () => rows.size,
    getFacets: async () => ({ total: rows.size, languages: [], tags: [] }),
    getSnippet: async (id) => rows.get(id) ?? null,
    createSnippet: async (data, ownerId: UserId | null) => {
      const snippet = { ...data, id: nextId, ...(ownerId !== null && { userId: ownerId }) };
      nextId += 1;
      rows.set(snippet.id, snippet);
      return snippet;
    },
    updateSnippet: async (id, data) => {
      const existing = rows.get(id);
      if (!existing) return null;
      const snippet = { ...existing, ...data, tags: data.tags ?? existing.tags };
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

describe('GET /snippets paging', () => {
  /** Applies the paging options only, and remembers what it was asked. */
  const buildPagedApp = async (count: number) => {
    const rows: Snippet[] = Array.from({ length: count }, (_, index) => ({ id: index + 1, ...input }));
    const asked: ListSnippetsOptions[] = [];
    const store: SnippetStore = {
      ...createMemoryStore(rows),
      listSnippets: async (options) => {
        asked.push(options);
        const { order, cursor, limit } = options;
        const inOrder = order === 'asc' ? rows : [...rows].reverse();
        const after = inOrder.filter(({ id }) => !cursor || (order === 'asc' ? id > cursor : id < cursor));
        return after.slice(0, limit);
      },
    };
    const app = Fastify();
    app.setErrorHandler((error, _request, reply) => reply.status(error instanceof ZodError ? 400 : 500).send({}));
    await registerSnippetRoutes(app, store, new SnippetCache(), createRequireUser(config, undefined));
    const get = async (query = '') => {
      const response = await app.inject({ method: 'GET', url: `/snippets${query}` });
      return {
        status: response.statusCode,
        ids: response.statusCode === 200 ? response.json().map((snippet: Snippet) => snippet.id) : [],
        total: Number(response.headers['x-total-count']),
        next: response.headers['x-next-cursor'] && Number(response.headers['x-next-cursor']),
      };
    };
    return { get, asked };
  };

  it('still gives a client that knows no paging the whole list as an array', async () => {
    const { get } = await buildPagedApp(150);
    const { ids, next } = await get('?_sort=id&_order=desc');
    expect(ids).toHaveLength(150);
    expect(next).toBeUndefined();
  });

  it('walks every page once, in order, and says when it is done', async () => {
    const { get } = await buildPagedApp(5);
    expect(await get('?limit=2')).toMatchObject({ ids: [5, 4], total: 5, next: 4 });
    expect(await get('?limit=2&cursor=4')).toMatchObject({ ids: [3, 2], total: 5, next: 2 });
    expect(await get('?limit=2&cursor=2')).toMatchObject({ ids: [1], total: 5, next: undefined });
  });

  it('has no next page when the last one is exactly full', async () => {
    const { get } = await buildPagedApp(4);
    expect(await get('?limit=2&cursor=3')).toMatchObject({ ids: [2, 1], next: undefined });
  });

  it('goes the other way with _order=asc', async () => {
    const { get } = await buildPagedApp(5);
    expect(await get('?limit=2&cursor=2&_order=asc')).toMatchObject({ ids: [3, 4], next: 4 });
  });

  it('caches a first page apart from the whole list and from other sizes', async () => {
    const { get, asked } = await buildPagedApp(5);
    await get('?limit=2');
    expect((await get()).ids).toHaveLength(5);
    expect((await get('?limit=3')).ids).toHaveLength(3);
    expect(await get('?limit=2')).toMatchObject({ ids: [5, 4], total: 5, next: 4 });
    expect(asked).toHaveLength(3);
  });

  it('normalizes one tag or several, and passes every filter on together', async () => {
    const { get, asked } = await buildPagedApp(5);
    await get('?tag=%23React&tag=Hooks&language=typescript&q=timer&id=3&id=4');
    await get('?tag=c%2B%2B');
    expect(asked).toMatchObject([
      { tags: ['react', 'hooks'], language: 'typescript', query: 'timer', ids: [3, 4] },
      { tags: ['c++'] },
    ]);
  });

  it.each(['?limit=0', '?limit=101', '?limit=x', '?cursor=-1', '?id=x', `?tag=${'a'.repeat(61)}`, '?tag=a%00b'])(
    'answers 400 to %s',
    async (query) => {
      const { get } = await buildPagedApp(1);
      expect((await get(query)).status).toBe(400);
    },
  );
});

describe('tags on a snippet', () => {
  it('stores them in one spelling, without repeats', async () => {
    const { app } = await buildTestApp();
    const response = await app.inject({
      method: 'POST', url: '/snippets', payload: { ...input, tags: ['#React', 'react', 'React Hooks', ' '] },
    });
    expect(response.json()).toMatchObject({ tags: ['react', 'react-hooks'] });
  });

  it('leaves them alone when an older client saves without them, and clears them when asked', async () => {
    const { app, store } = await buildTestApp();
    const put = (payload: object) => app.inject({ method: 'PUT', url: '/snippets/1', payload });

    await put({ ...input, tags: ['react'] });
    await put({ ...input, title: 'From an older client' });
    expect(await store.getSnippet(1)).toMatchObject({ title: 'From an older client', tags: ['react'] });

    await put({ ...input, tags: [] });
    expect(await store.getSnippet(1)).toMatchObject({ tags: [] });
  });

  it.each([
    ['too many', Array.from({ length: SNIPPET_LIMITS.tags + 1 }, (_, index) => `tag${index}`)],
    ['one too long', ['x'.repeat(SNIPPET_LIMITS.tag + 1)]],
    ['one that is not text', [1]],
  ])('refuses %s', async (_label, tags) => {
    const { app } = await buildTestApp();
    app.setErrorHandler((error, _request, reply) => reply.status(error instanceof ZodError ? 400 : 500).send({}));
    const response = await app.inject({ method: 'POST', url: '/snippets', payload: { ...input, tags } });
    expect(response.statusCode).toBe(400);
  });

  it('serves the counts without taking "facets" for an id', async () => {
    const { app } = await buildTestApp();
    const response = await app.inject({ method: 'GET', url: '/snippets/facets?tag=react' });
    expect(response.json()).toEqual({ total: 2, languages: [], tags: [] });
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
