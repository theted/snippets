import { and, asc, count, countDistinct, desc, eq, getTableColumns, gt, lt, sql } from 'drizzle-orm';
import { CreateSnippet, Snippet, SnippetFacets, SnippetId, UserId } from '../../src/types';
import { DrizzleDb } from './db';
import { SnippetRow, snippets } from './schema';
import { snippetConditions } from './snippetFilter';
import { ListSnippetsOptions, SnippetFilter, SnippetStats, SnippetStore, TagsUnavailableError } from './snippetStore';
import { createTagsCheck, replaceTags } from './snippetTags';

const mapSnippetRow = ({ tags, ...row }: SnippetRow & { tags?: string[] }): Snippet => {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    description: row.description ?? '',
    language: row.language,
    ...(tags && { tags }),
    ...(row.userId !== null && { userId: row.userId }),
  };
};

const toRow = (input: CreateSnippet) => ({
  title:       input.title,
  content:     input.content,
  description: input.description ?? '',
  language:    input.language ?? 'javascript',
});

/** Every column, and the tags when there is a table to read them from. */
const selection = (withTags: boolean) => ({
  ...getTableColumns(snippets),
  ...(withTags && {
    tags: sql<string[]>`ARRAY(SELECT t.tag FROM snippet_tags t WHERE t.snippet_id = snippets.id ORDER BY t.tag)`,
  }),
});

export const createPostgresSnippetStore = (db: DrizzleDb): SnippetStore => {
  const hasTags = createTagsCheck(db);

  const getSnippet = async (id: SnippetId): Promise<Snippet | null> => {
    const [row] = await db
      .select(selection(await hasTags()))
      .from(snippets)
      .where(eq(snippets.id, id))
      .limit(1);

    return row ? mapSnippetRow(row) : null;
  };

  /** Tags are either stored or refused, never dropped in silence. */
  const requireTagsFor = async ({ tags = [] }: CreateSnippet) => {
    const withTags = await hasTags();
    if (tags.length > 0 && !withTags) throw new TagsUnavailableError();
    return withTags;
  };

  return {
    getSnippet,

    async listSnippets({ order = 'desc', cursor, limit, ...filter }: ListSnippetsOptions): Promise<Snippet[]> {
      const withTags = await hasTags();
      const rows = db
        .select(selection(withTags))
        .from(snippets)
        .where(and(
          snippetConditions(filter, withTags),
          cursor === undefined ? undefined : (order === 'asc' ? gt : lt)(snippets.id, cursor),
        ))
        .orderBy(order === 'asc' ? asc(snippets.id) : desc(snippets.id));

      return (await (limit === undefined ? rows : rows.limit(limit))).map(mapSnippetRow);
    },

    async countSnippets(filter: SnippetFilter): Promise<number> {
      const [row] = await db
        .select({ total: count() })
        .from(snippets)
        .where(snippetConditions(filter, await hasTags()));

      return row.total;
    },

    async getFacets({ language, tags }): Promise<SnippetFacets> {
      const withTags = await hasTags();
      const size = sql<number>`COUNT(*)::int`;
      const languages = await db
        .select({ language: snippets.language, count: size })
        .from(snippets)
        .where(snippetConditions({ tags }, withTags))
        .groupBy(snippets.language)
        .orderBy(desc(size), asc(snippets.language));

      const tagged = withTags
        ? await db.execute<{ tag: string; count: number }>(sql`
            SELECT st.tag, COUNT(*)::int AS count
            FROM snippet_tags st JOIN snippets ON snippets.id = st.snippet_id
            WHERE ${snippetConditions({ language, tags }, withTags) ?? sql`TRUE`}
            GROUP BY st.tag ORDER BY count DESC, st.tag`)
        : { rows: [] };

      return {
        total: languages.reduce((total, row) => total + row.count, 0),
        languages,
        tags: tagged.rows,
      };
    },

    async createSnippet(input: CreateSnippet, ownerId: UserId | null): Promise<Snippet> {
      const withTags = await requireTagsFor(input);

      return db.transaction(async (tx) => {
        const [row] = await tx.insert(snippets).values({ ...toRow(input), userId: ownerId }).returning();
        if (!withTags) return mapSnippetRow(row);

        const tags = [...(input.tags ?? [])].sort();
        await replaceTags(tx, row.id, tags);
        return mapSnippetRow({ ...row, tags });
      });
    },

    async updateSnippet(id: SnippetId, input: CreateSnippet): Promise<Snippet | null> {
      const withTags = await requireTagsFor(input);

      const found = await db.transaction(async (tx) => {
        const updated = await tx
          .update(snippets)
          .set({ ...toRow(input), updatedAt: new Date() })
          .where(eq(snippets.id, id))
          .returning({ id: snippets.id });
        if (updated.length > 0 && withTags && input.tags) await replaceTags(tx, id, input.tags);
        return updated.length > 0;
      });

      return found ? getSnippet(id) : null;
    },

    async deleteSnippet(id: SnippetId): Promise<boolean> {
      const deleted = await db
        .delete(snippets)
        .where(eq(snippets.id, id))
        .returning({ id: snippets.id });

      return deleted.length > 0;
    },

    async getStats(): Promise<SnippetStats> {
      const [row] = await db
        .select({
          totalSnippets:   count(),
          totalLanguages:  countDistinct(snippets.language),
          totalLines:      sql<number>`COALESCE(SUM(array_length(string_to_array(${snippets.content}, E'\\n'), 1)), 0)`,
          totalBytes:      sql<number>`COALESCE(SUM(octet_length(${snippets.content})), 0)`,
        })
        .from(snippets);

      const topLanguages = await db
        .select({
          language:   snippets.language,
          count:      sql<number>`COUNT(*)::int`,
          totalBytes: sql<number>`COALESCE(SUM(octet_length(${snippets.content})), 0)::int`,
        })
        .from(snippets)
        .groupBy(snippets.language)
        .orderBy(sql`COALESCE(SUM(octet_length(${snippets.content})), 0) DESC`, sql`COUNT(*) DESC`);

      return {
        totalSnippets:   row.totalSnippets,
        totalLanguages:  row.totalLanguages,
        totalLines:      row.totalLines,
        totalBytes:      row.totalBytes,
        topLanguages,
      };
    },

    async close(): Promise<void> {},
  };
};
