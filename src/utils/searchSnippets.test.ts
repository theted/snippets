// @vitest-environment node
import { countLanguages, searchSnippets } from './searchSnippets';

const snippets = [
  { id: 1, title: 'Debounce', content: 'setTimeout(fn, ms)', language: 'typescript' },
  { id: 2, title: 'Retry', description: 'with jitter', content: 'time.sleep(1)', language: 'python' },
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

test('counts languages, most used first', () => {
  expect(countLanguages(snippets)).toEqual([
    { language: 'python', count: 2 },
    { language: 'csharp', count: 1 },
    { language: 'typescript', count: 1 },
  ]);
});
