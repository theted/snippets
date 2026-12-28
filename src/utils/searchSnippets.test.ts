// @vitest-environment node
import { countFacets, filterSnippets, searchSnippets } from './searchSnippets';

const snippets = [
  { id: 1, title: 'Debounce', content: 'setTimeout(fn, ms)', language: 'typescript', tags: ['timing', 'events'] },
  { id: 2, title: 'Retry', description: 'with jitter', content: 'time.sleep(1)', language: 'python', tags: ['timing', 'http'] },
  { id: 3, title: 'LINQ', content: 'items.Where(x => x)', language: 'csharp' },
  { id: 4, title: 'Backoff', content: 'sleep 1', language: 'python' },
];
const ids = (query: string) => searchSnippets(snippets, query).map(({ id }) => id);

test('matches title, description, code and language label', () => {
  expect(ids('debounce')).toEqual([1]);
  expect(ids('JITTER')).toEqual([2]);
  expect(ids('.where(')).toEqual([3]);
  expect(ids('c#')).toEqual([3]);
});

test('requires every word, in any order', () => {
  expect(ids('jitter retry')).toEqual([2]);
  expect(ids('jitter debounce')).toEqual([]);
});

test('returns everything for a blank query', () => {
  expect(ids('  ')).toEqual([1, 2, 3, 4]);
});

test('matches a tag, with or without the hash', () => {
  expect(ids('timing')).toEqual([1, 2]);
  expect(ids('#http')).toEqual([2]);
});

test('combines language, tags and search', () => {
  const found = (filter: Parameters<typeof filterSnippets>[1]) => filterSnippets(snippets, filter).map(({ id }) => id);

  expect(found({ tags: ['timing'] })).toEqual([1, 2]);
  expect(found({ tags: ['timing', 'http'] })).toEqual([2]);
  expect(found({ tags: ['timing'], language: 'typescript' })).toEqual([1]);
  expect(found({ tags: ['timing'], language: 'typescript', q: 'jitter' })).toEqual([]);
  expect(found({ ids: [4, 1] })).toEqual([1, 4]);
});

test('counts languages and tags, most used first', () => {
  expect(countFacets(snippets)).toEqual({
    total: 4,
    languages: [
      { language: 'python', count: 2 },
      { language: 'csharp', count: 1 },
      { language: 'typescript', count: 1 },
    ],
    tags: [{ tag: 'timing', count: 2 }, { tag: 'events', count: 1 }, { tag: 'http', count: 1 }],
  });
});

test('counts what each further choice would leave', () => {
  expect(countFacets(snippets, { language: 'python', tags: ['timing'] })).toEqual({
    total: 2,
    languages: [{ language: 'python', count: 1 }, { language: 'typescript', count: 1 }],
    tags: [{ tag: 'http', count: 1 }, { tag: 'timing', count: 1 }],
  });
});
