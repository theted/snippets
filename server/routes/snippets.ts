import { FastifyInstance, FastifyReply, FastifyRequest, preHandlerAsyncHookHandler } from 'fastify';
import { z } from 'zod';
import { SNIPPET_LIMITS, Snippet } from '../../src/types';
import { normalizeTags } from '../../src/utils/tags';
import { SnippetCache, SnippetPage } from '../cache/snippetCache';
import { ListSnippetsOptions, SnippetStore } from '../database/snippetStore';

const DEFAULT_LANGUAGE = 'javascript';

const MAX_QUERY_LENGTH = 200;
const MAX_PAGE_SIZE = 100;
const MAX_IDS = 500;
/** Before normalizing: room for a "#" and stray spaces. */
const MAX_RAW_TAG_LENGTH = SNIPPET_LIMITS.tag * 2;

/** Postgres text cannot hold NUL, so reject it up front with a 400. */
const storable = (value: string) => !value.includes('\u0000');
const NOT_STORABLE = 'Text cannot contain NUL characters';

const snippetIdSchema = z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER);

/** ?tag=a&tag=b gives an array, ?tag=a a string. */
const listOf = <T extends z.ZodType>(item: T, max: number) => z.preprocess(
  (value) => (value === undefined || Array.isArray(value) ? value : [value]),
  z.array(item).max(max).optional(),
);

const tagSchema = z.string().max(MAX_RAW_TAG_LENGTH, `A tag must be ${SNIPPET_LIMITS.tag} characters or fewer`)
  .refine(storable, NOT_STORABLE);

const languageSchema = z.string().max(SNIPPET_LIMITS.language).refine(storable, NOT_STORABLE);

const facetsQuerySchema = z.object({
  language: languageSchema.optional(),
  tag: listOf(tagSchema, SNIPPET_LIMITS.tags),
});

const listQuerySchema = facetsQuerySchema.extend({
  q: z.string().max(MAX_QUERY_LENGTH, `Search must be ${MAX_QUERY_LENGTH} characters or fewer`)
    .refine(storable, NOT_STORABLE).optional(),
  id: listOf(snippetIdSchema, MAX_IDS),
  _sort: z.literal('id').optional(),
  _order: z.enum(['asc', 'desc']).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).optional(),
  cursor: snippetIdSchema.optional(),
});

const snippetParamsSchema = z.object({ id: snippetIdSchema });

const snippetInputSchema = z.object({
  title: z.string().trim().min(1, 'Title is required')
    .max(SNIPPET_LIMITS.title, `Title must be ${SNIPPET_LIMITS.title} characters or fewer`)
    .refine(storable, NOT_STORABLE),
  content: z.string().trim().min(1, 'Content is required')
    .max(SNIPPET_LIMITS.content, `Content must be ${SNIPPET_LIMITS.content} characters or fewer`)
    .refine(storable, NOT_STORABLE),
  description: z.string()
    .max(SNIPPET_LIMITS.description, `Description must be ${SNIPPET_LIMITS.description} characters or fewer`)
    .refine(storable, NOT_STORABLE)
    .optional().default(''),
  language: z.string().trim().min(1)
    .max(SNIPPET_LIMITS.language, `Language must be ${SNIPPET_LIMITS.language} characters or fewer`)
    .refine(storable, NOT_STORABLE)
    .default(DEFAULT_LANGUAGE),
  // Optional, so a client from before tags leaves them alone.
  tags: z.array(tagSchema).max(SNIPPET_LIMITS.tags * 2).transform(normalizeTags)
    .refine((tags) => tags.length <= SNIPPET_LIMITS.tags, `A snippet can have ${SNIPPET_LIMITS.tags} tags`)
    .refine(
      (tags) => tags.every((tag) => tag.length <= SNIPPET_LIMITS.tag),
      `A tag must be ${SNIPPET_LIMITS.tag} characters or fewer`,
    )
    .optional(),
});

/** One row more than asked for tells whether there is a next page. */
const loadPage = async (
  store: SnippetStore,
  { limit, ...options }: ListSnippetsOptions,
): Promise<SnippetPage> => {
  if (limit === undefined) {
    const snippets = await store.listSnippets(options);
    return { snippets, total: snippets.length, nextCursor: null };
  }

  const { cursor, order, ...filter } = options;
  const [rows, total] = await Promise.all([
    store.listSnippets({ ...options, limit: limit + 1 }),
    store.countSnippets(filter),
  ]);
  const snippets = rows.slice(0, limit);

  return { snippets, total, nextCursor: rows.length > limit ? snippets[limit - 1].id : null };
};

export const registerSnippetRoutes = async (
  app: FastifyInstance,
  store: SnippetStore,
  cache: SnippetCache,
  requireUser: preHandlerAsyncHookHandler,
) => {
  /**
   * Loads a snippet the current user may modify, or sends 404/403.
   * `authUser` is only null when auth is disabled, in which case anyone may
   * modify any snippet.
   */
  const findOwnedSnippet = async (
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<Snippet | null> => {
    const { id } = snippetParamsSchema.parse(request.params);
    const snippet = await store.getSnippet(id);

    if (!snippet) {
      await reply.status(404).send({ errors: [`Snippet ${id} was not found.`] });
      return null;
    }

    if (request.authUser && snippet.userId !== request.authUser.id) {
      await reply.status(403).send({ errors: ['You can only change your own snippets.'] });
      return null;
    }

    return snippet;
  };

  app.get('/health', async () => ({ ok: true }));

  /**
   * A plain array, whole unless `limit` is given: clients from before paging read it as is.
   * X-Total-Count and X-Next-Cursor (absent on the last page) carry the rest.
   */
  app.get('/snippets', async (request, reply) => {
    const { q, language, tag, id, limit, cursor, _order: order = 'desc' } = listQuerySchema.parse(request.query);
    const isUnfiltered = !q && !language && !tag && !id && !cursor;
    // Key by everything else that changes the result.
    const cacheKey = `${order}:${limit ?? 'all'}`;

    let page = isUnfiltered ? cache.get(cacheKey) : null;
    if (!page) {
      page = await loadPage(store, {
        query: q, language, tags: tag && normalizeTags(tag), ids: id, order, limit, cursor,
      });
      if (isUnfiltered) cache.set(page, cacheKey);
    }

    reply.header('X-Total-Count', page.total);
    if (page.nextCursor !== null) reply.header('X-Next-Cursor', page.nextCursor);
    return page.snippets;
  });

  app.get('/snippets/facets', async (request) => {
    const { language, tag } = facetsQuerySchema.parse(request.query);
    return store.getFacets({ language, tags: tag && normalizeTags(tag) });
  });

  app.get('/snippets/:id', async (request, reply) => {
    const { id } = snippetParamsSchema.parse(request.params);
    const snippet = await store.getSnippet(id);

    if (!snippet) {
      reply.status(404);
      return { errors: [`Snippet ${id} was not found.`] };
    }

    return snippet;
  });

  app.post('/snippets', { preHandler: requireUser }, async (request, reply) => {
    const payload = snippetInputSchema.parse(request.body);
    const snippet = await store.createSnippet(payload, request.authUser?.id ?? null);
    cache.invalidate();
    reply.status(201);
    return snippet;
  });

  app.put('/snippets/:id', { preHandler: requireUser }, async (request, reply) => {
    const payload = snippetInputSchema.parse(request.body);
    const existing = await findOwnedSnippet(request, reply);
    if (!existing) return reply;

    const { id } = existing;
    const snippet = await store.updateSnippet(id, payload);

    if (!snippet) {
      reply.status(404);
      return { errors: [`Snippet ${id} was not found.`] };
    }

    cache.invalidate();
    return snippet;
  });

  app.delete('/snippets/:id', { preHandler: requireUser }, async (request, reply) => {
    const existing = await findOwnedSnippet(request, reply);
    if (!existing) return reply;

    const { id } = existing;
    const deleted = await store.deleteSnippet(id);

    if (!deleted) {
      reply.status(404);
      return { errors: [`Snippet ${id} was not found.`] };
    }

    cache.invalidate();
    reply.status(204);
    return null;
  });
};
