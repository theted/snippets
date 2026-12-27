import { FastifyInstance, FastifyReply, FastifyRequest, preHandlerHookHandler } from 'fastify';
import { z } from 'zod';
import { CreateSnippet, SNIPPET_LIMITS, Snippet } from '../../src/types';
import { SnippetCache } from '../cache/snippetCache';
import { SnippetStore } from '../database/snippetStore';

const DEFAULT_LANGUAGE = 'javascript';

const MAX_QUERY_LENGTH = 200;

/** Postgres text cannot hold NUL, so reject it up front with a 400. */
const storable = (value: string) => !value.includes('\u0000');
const NOT_STORABLE = 'Text cannot contain NUL characters';

const listQuerySchema = z.object({
  q: z.string().max(MAX_QUERY_LENGTH, `Search must be ${MAX_QUERY_LENGTH} characters or fewer`)
    .refine(storable, NOT_STORABLE).optional(),
  language: z.string().max(SNIPPET_LIMITS.language).refine(storable, NOT_STORABLE).optional(),
  _sort: z.literal('id').optional(),
  _order: z.enum(['asc', 'desc']).optional(),
});

const snippetParamsSchema = z.object({
  id: z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER),
});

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
});

const normalizeSnippetInput = (input: z.infer<typeof snippetInputSchema>): CreateSnippet => {
  return {
    title: input.title,
    content: input.content,
    description: input.description,
    language: input.language,
  };
};

export const registerSnippetRoutes = async (
  app: FastifyInstance,
  store: SnippetStore,
  cache: SnippetCache,
  requireUser: preHandlerHookHandler,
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

  app.get('/snippets', async (request) => {
    const query = listQuerySchema.parse(request.query);
    const isUnfiltered = !query.q && !query.language;

    // Key by everything that changes the result (order/sort), not just "unfiltered".
    const cacheKey = `${query._sort ?? ''}:${query._order ?? ''}`;

    if (isUnfiltered) {
      const cached = cache.get(cacheKey);
      if (cached) return cached;
    }

    const snippets = await store.listSnippets({
      query: query.q,
      language: query.language,
      sortBy: query._sort,
      order: query._order,
    });

    if (isUnfiltered) {
      cache.set(snippets, cacheKey);
    }

    return snippets;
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
    const payload = normalizeSnippetInput(snippetInputSchema.parse(request.body));
    const snippet = await store.createSnippet(payload, request.authUser?.id ?? null);
    cache.invalidate();
    reply.status(201);
    return snippet;
  });

  app.put('/snippets/:id', { preHandler: requireUser }, async (request, reply) => {
    const payload = normalizeSnippetInput(snippetInputSchema.parse(request.body));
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
