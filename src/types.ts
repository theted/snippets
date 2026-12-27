import { z } from 'zod';

export const SnippetSchema = z.object({
  id: z.number(),
  userId: z.number().optional(),
  title: z.string(),
  content: z.string(),
  description: z.string().optional(),
  language: z.string().optional(),
  tags: z.array(z.string()).optional(),
  private: z.boolean().optional(),
});

export type Snippet = z.infer<typeof SnippetSchema>;
export type SnippetId = Snippet['id'];

export const CreateSnippetSchema = SnippetSchema.omit({ id: true });
export type CreateSnippet = z.infer<typeof CreateSnippetSchema>;

export const SNIPPET_LIMITS = {
  title: 100,
  description: 500,
  language: 40,
  content: 200_000,
  tag: 30,
  tags: 10,
} as const;

export const SnippetFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(SNIPPET_LIMITS.title, `Title must be ${SNIPPET_LIMITS.title} characters or fewer`),
  content: z.string().min(1, 'Code is required').max(SNIPPET_LIMITS.content, `Code must be ${SNIPPET_LIMITS.content} characters or fewer`),
  description: z.string().max(SNIPPET_LIMITS.description, `Description must be ${SNIPPET_LIMITS.description} characters or fewer`),
  language: z.string().min(1, 'Language is required').max(SNIPPET_LIMITS.language),
  tags: z.array(z.string().max(SNIPPET_LIMITS.tag, `A tag must be ${SNIPPET_LIMITS.tag} characters or fewer`))
    .max(SNIPPET_LIMITS.tags, `A snippet can have ${SNIPPET_LIMITS.tags} tags`),
});

export type SnippetFormValues = z.infer<typeof SnippetFormSchema>;

/** How many snippets there are per language and per tag. */
export const SnippetFacetsSchema = z.object({
  total: z.number(),
  languages: z.array(z.object({ language: z.string(), count: z.number() })),
  tags: z.array(z.object({ tag: z.string(), count: z.number() })),
});

export type SnippetFacets = z.infer<typeof SnippetFacetsSchema>;

export const AuthUserSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  displayName: z.string(),
  avatarUrl: z.string().optional(),
});

export type AuthUser = z.infer<typeof AuthUserSchema>;
export type UserId = AuthUser['id'];

export const AuthSessionResponseSchema = z.object({
  authEnabled: z.boolean(),
  user: AuthUserSchema.nullable(),
});

export type AuthSessionResponse = z.infer<typeof AuthSessionResponseSchema>;
