import type { Snippet } from '../types';
import { getLanguageLabel } from './language';

const searchableText = (snippet: Snippet) => [
  snippet.title,
  snippet.description,
  snippet.content,
  snippet.language,
  getLanguageLabel(snippet.language),
].join('\n').toLowerCase();

/** Every word has to appear somewhere in the title, description, code or language. */
export const searchSnippets = (snippets: Snippet[], query: string): Snippet[] => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return snippets;

  return snippets.filter((snippet) => {
    const text = searchableText(snippet);
    return words.every((word) => text.includes(word));
  });
};

/** Languages in use, most snippets first. */
export const countLanguages = (snippets: Snippet[]) => {
  const counts = new Map<string, number>();
  snippets.forEach(({ language = 'plaintext' }) => counts.set(language, (counts.get(language) ?? 0) + 1));

  return [...counts]
    .map(([language, count]) => ({ language, count }))
    .sort((a, b) => b.count - a.count || a.language.localeCompare(b.language));
};
