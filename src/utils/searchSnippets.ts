import type { Snippet, SnippetFacets } from '../types';
import { getLanguageLabel } from './language';

/** What a list shows. The API filters the same way: server/database/snippetFilter.ts. */
export type SnippetFilter = {
  q?: string;
  language?: string;
  /** A snippet has to carry all of them. */
  tags?: string[];
  ids?: number[];
};

const searchableText = (snippet: Snippet) => [
  snippet.title,
  snippet.description,
  snippet.content,
  snippet.language,
  getLanguageLabel(snippet.language),
  ...(snippet.tags ?? []).map((tag) => `#${tag}`),
].join('\n').toLowerCase();

export const searchWords = (query: string): string[] => query.toLowerCase().split(/\s+/).filter(Boolean);

/** Every word has to appear somewhere in the title, description, code, language or tags. */
export const searchSnippets = (snippets: Snippet[], query: string): Snippet[] => {
  const words = searchWords(query);
  if (words.length === 0) return snippets;

  return snippets.filter((snippet) => {
    const text = searchableText(snippet);
    return words.every((word) => text.includes(word));
  });
};

export const filterSnippets = (
  snippets: Snippet[],
  { q = '', language, tags = [], ids }: SnippetFilter,
): Snippet[] => searchSnippets(
  snippets.filter((snippet) => (!language || snippet.language === language)
    && tags.every((tag) => snippet.tags?.includes(tag))
    && (!ids || ids.includes(snippet.id))),
  q,
);

/** Counts each value, most used first. */
const tally = (values: string[]): [string, number][] => {
  const counts = new Map<string, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return [...counts].sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b));
};

/** The counts GET /snippets/facets gives: languages within the tags, tags within both. */
export const countFacets = (
  snippets: Snippet[],
  { language, tags }: Pick<SnippetFilter, 'language' | 'tags'> = {},
): SnippetFacets => {
  const tagged = filterSnippets(snippets, { tags });

  return {
    total: tagged.length,
    languages: tally(tagged.map((snippet) => snippet.language ?? 'plaintext'))
      .map(([name, count]) => ({ language: name, count })),
    tags: tally(filterSnippets(tagged, { language }).flatMap((snippet) => snippet.tags ?? []))
      .map(([tag, count]) => ({ tag, count })),
  };
};

/** Languages in use, most snippets first. */
export const countLanguages = (snippets: Snippet[]) => countFacets(snippets).languages;
