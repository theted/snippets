import { and, eq, notInArray, sql } from 'drizzle-orm';
import { SnippetId } from '../../src/types';
import { DrizzleDb } from './db';
import { snippetTags } from './schema';

type Transaction = Parameters<Parameters<DrizzleDb['transaction']>[0]>[0];

/**
 * Whether migration 007 has run. A deploy does not apply migrations when CI has no
 * database credentials, so this code can go live first: the archive then works as
 * before, without tags, and picks them up as soon as the table is there.
 */
export const createTagsCheck = (db: DrizzleDb) => {
  let exists = false;

  return async (): Promise<boolean> => {
    if (!exists) {
      const { rows } = await db.execute<{ found: boolean }>(
        sql`SELECT to_regclass('snippet_tags') IS NOT NULL AS found`,
      );
      exists = rows[0].found;
    }
    return exists;
  };
};

/** Leaves the snippet with exactly these tags. */
export const replaceTags = async (tx: Transaction, snippetId: SnippetId, tags: string[]) => {
  await tx.delete(snippetTags).where(and(
    eq(snippetTags.snippetId, snippetId),
    tags.length > 0 ? notInArray(snippetTags.tag, tags) : undefined,
  ));
  if (tags.length > 0) {
    await tx.insert(snippetTags).values(tags.map((tag) => ({ snippetId, tag }))).onConflictDoNothing();
  }
};
