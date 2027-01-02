import {
  bigint, bigserial, index, pgTable, primaryKey, text, timestamp, uniqueIndex, varchar,
} from 'drizzle-orm/pg-core';

export const snippets = pgTable('snippets', {
  id:          bigserial('id', { mode: 'number' }).primaryKey(),
  title:       varchar('title').notNull(),
  content:     text('content').notNull(),
  description: text('description'),
  language:    varchar('language').notNull(),
  // Read only when Drizzle builds the schema, by which time `users` exists.
  // eslint-disable-next-line @typescript-eslint/no-use-before-define
  userId:      bigint('user_id', { mode: 'number' }).references(() => users.id, { onDelete: 'set null' }),
  updatedAt:   timestamp('updated_at').defaultNow(),
});

/** Migration 007. It may not have run yet: see snippetTags.ts. */
export const snippetTags = pgTable('snippet_tags', {
  snippetId: bigint('snippet_id', { mode: 'number' }).notNull().references(() => snippets.id, { onDelete: 'cascade' }),
  tag:       text('tag').notNull(),
}, (table) => [
  primaryKey({ columns: [table.snippetId, table.tag] }),
  index('snippet_tags_tag_idx').on(table.tag),
]);

export const users = pgTable('users', {
  id:          bigserial('id', { mode: 'number' }).primaryKey(),
  email:       varchar('email').notNull().unique(),
  displayName: varchar('display_name').notNull(),
  avatarUrl:   varchar('avatar_url'),
  updatedAt:   timestamp('updated_at').defaultNow(),
});

export const userIdentities = pgTable('user_identities', {
  provider:        varchar('provider').notNull(),
  providerSubject: varchar('provider_subject').notNull(),
  userId:          bigint('user_id', { mode: 'number' }).notNull().references(() => users.id),
  email:           varchar('email').notNull(),
  updatedAt:       timestamp('updated_at').defaultNow(),
}, (table) => [
  uniqueIndex('user_identities_provider_subject_idx').on(table.provider, table.providerSubject),
]);

export type SnippetRow      = typeof snippets.$inferSelect;
export type UserRow         = typeof users.$inferSelect;
export type UserIdentityRow = typeof userIdentities.$inferSelect;
