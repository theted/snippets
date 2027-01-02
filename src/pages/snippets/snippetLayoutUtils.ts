import type { CSSProperties } from 'react';
import {
  DEFAULT_SNIPPET_LAYOUT,
  type SnippetLayout,
} from '../../config';
import { getLanguageLabel } from '../../utils/language';

export const LAYOUT_OPTIONS: SnippetLayout[] = [
  'auto',
  'spotlight',
  'cascade',
  'grid',
  'masonry',
  'stream',
];

const VALID_LAYOUTS = new Set<SnippetLayout>(LAYOUT_OPTIONS);

export const LAYOUT_CLASSES: Record<'stream' | 'grid', string> = {
  stream: 'mt-12 flex flex-col gap-14 md:mt-16 md:gap-20',
  grid: 'mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 md:mt-16 md:gap-10 xl:grid-cols-3',
};

export const CASCADE_PATTERN = [1, 2, 3, 2];
export const CASCADE_ROW_CLASSES = [
  'grid-cols-1',
  'grid-cols-1 sm:grid-cols-2',
  'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
];

let snippetsLoaded = false;

export const markSnippetsLoaded = () => {
  snippetsLoaded = true;
};

export const resetSnippetsLoaded = () => {
  snippetsLoaded = false;
};

export const getSnippetRevealProps = (index?: number) => {
  if (snippetsLoaded) {
    return {};
  }

  return {
    className: 'snippet-stream-item',
    style: index === undefined ? undefined : ({ '--item-index': index } as CSSProperties),
  };
};

export const getStoredSnippetLayout = (): SnippetLayout => {
  const savedLayout = window.localStorage.getItem('snippetLayout') as SnippetLayout | null;

  if (savedLayout && VALID_LAYOUTS.has(savedLayout)) {
    return savedLayout;
  }

  if (window.localStorage.getItem('autoSize') === 'true') {
    return 'auto';
  }

  return DEFAULT_SNIPPET_LAYOUT;
};

export const getSnippetEmptyStateMessage = (languageFilter: string | null) => {
  if (!languageFilter) {
    return 'No snippets yet — create one to get started.';
  }

  return `No snippets with language "${getLanguageLabel(languageFilter)}"`;
};

const joinWithAnd = (parts: string[]) => (
  parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]
);

/** Says what an empty list was asked for, so it is clear what to take away. */
export const describeFilter = (
  { language, tags, query }: { language: string | null; tags: string[]; query: string },
) => [
  query ? `Nothing matches “${query}”` : 'Nothing',
  language ? ` in ${getLanguageLabel(language)}` : '',
  tags.length > 0 ? ` tagged ${joinWithAnd(tags.map((tag) => `#${tag}`))}` : '',
  '.',
].join('');

export const groupByCascade = <T,>(items: T[]) => {
  const groups: T[][] = [];
  let index = 0;
  let patternIndex = 0;

  while (index < items.length) {
    const size = CASCADE_PATTERN[patternIndex % CASCADE_PATTERN.length];
    groups.push(items.slice(index, index + size));
    index += size;
    patternIndex += 1;
  }

  return groups;
};
