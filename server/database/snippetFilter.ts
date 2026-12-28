import { and, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { LANGUAGE_MAP } from '../../src/languageNames';
import { snippets } from './schema';
import { SnippetFilter } from './snippetStore';

const MAX_WORDS = 12;

/** % and _ are wildcards in ILIKE. A search for "100%" or "snake_case" means those characters. */
const containing = (word: string) => `%${word.replace(/[\\%_]/g, '\\$&')}%`;

/** "c#" finds csharp: people search for the name they see. */
const languagesNamed = (word: string) => Object.entries(LANGUAGE_MAP)
  .filter(([, label]) => label.toLowerCase().includes(word))
  .map(([language]) => language);

const wordCondition = (word: string, withTags: boolean) => {
  const term = containing(word);

  return or(
    ilike(snippets.title, term),
    ilike(snippets.content, term),
    ilike(sql`COALESCE(${snippets.description}, '')`, term),
    ilike(snippets.language, term),
    inArray(snippets.language, languagesNamed(word)),
    withTags
      ? sql`EXISTS (SELECT 1 FROM snippet_tags t WHERE t.snippet_id = snippets.id AND '#' || t.tag ILIKE ${term})`
      : undefined,
  );
};

/** Carries all of the tags. */
const tagsCondition = (tags: string[]) => sql`snippets.id IN (
  SELECT t.snippet_id FROM snippet_tags t
  WHERE t.tag IN ${tags}
  GROUP BY t.snippet_id HAVING COUNT(*) = ${tags.length}
)`;

/** The same rules as src/utils/searchSnippets.ts, in SQL. `withTags` is false before migration 007. */
export const snippetConditions = (
  { query = '', language = '', tags = [], ids }: SnippetFilter,
  withTags: boolean,
): SQL | undefined => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean).slice(0, MAX_WORDS);

  return and(
    ...words.map((word) => wordCondition(word, withTags)),
    language.trim() ? eq(snippets.language, language.trim()) : undefined,
    ids ? inArray(snippets.id, ids) : undefined,
    tags.length === 0 ? undefined : (withTags ? tagsCondition(tags) : sql`FALSE`),
  );
};
