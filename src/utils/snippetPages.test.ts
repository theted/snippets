import type { Snippet } from '../types';
import * as api from './api';
import { fetchFacets, fetchSnippetPage } from './snippetPages';

vi.mock('./api', async () => (await import('../test/mockApi')).createMockApi());

const archive: Snippet[] = [5, 4, 3, 2, 1].map((id) => ({
  id, title: `Snippet ${id}`, content: '', language: id % 2 ? 'css' : 'go', tags: id > 2 ? ['new'] : [],
}));

afterEach(() => vi.clearAllMocks());

test('asks for a page of what matches the filter', async () => {
  vi.mocked(api.getList).mockResolvedValueOnce({ items: archive, total: 90, nextCursor: 1 });

  const page = await fetchSnippetPage({ q: 'a b', language: 'css', tags: ['x', 'y'] }, { cursor: 9, limit: 5 });

  expect(api.getList).toHaveBeenCalledWith(
    'snippets?q=a+b&language=css&tag=x&tag=y&_sort=id&_order=desc&limit=5&cursor=9',
  );
  expect(page).toEqual({ snippets: archive, total: 90, nextCursor: 1 });
});

describe('with an API that knows neither paging nor tags', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockImplementation(async (path) => {
      if (path.startsWith('snippets/facets')) throw new Error('Not found');
      return (path.includes('_order=asc') ? [...archive].reverse() : archive) as never;
    });
  });

  test('cuts the pages itself', async () => {
    const first = await fetchSnippetPage({}, { limit: 2 });
    expect(first.snippets.map(({ id }) => id)).toEqual([5, 4]);
    expect(first).toMatchObject({ total: 5, nextCursor: 4 });

    const last = await fetchSnippetPage({}, { limit: 3, cursor: 4 });
    expect(last.snippets.map(({ id }) => id)).toEqual([3, 2, 1]);
    expect(last.nextCursor).toBeNull();
  });

  test('finds the neighbours on both sides', async () => {
    const older = await fetchSnippetPage({}, { cursor: 3, limit: 1, order: 'desc' });
    const newer = await fetchSnippetPage({}, { cursor: 3, limit: 1, order: 'asc' });
    expect([older.snippets[0].id, newer.snippets[0].id]).toEqual([2, 4]);
  });

  test('filters and counts itself', async () => {
    const page = await fetchSnippetPage({ tags: ['new'], language: 'css' });
    expect(page.snippets.map(({ id }) => id)).toEqual([5, 3]);

    await expect(fetchFacets({ tags: ['new'] })).resolves.toEqual({
      total: 3,
      languages: [{ language: 'css', count: 2 }, { language: 'go', count: 1 }],
      tags: [{ tag: 'new', count: 3 }],
    });
  });
});
