import {
  keepPreviousData, useInfiniteQuery, useQuery, useQueryClient, type InfiniteData,
} from '@tanstack/react-query';
import type { Snippet, SnippetId } from '../types';
import { get } from '../utils/api';
import type { SnippetFilter } from '../utils/searchSnippets';
import { fetchFacets, fetchSnippetPage, type SnippetPage } from '../utils/snippetPages';

const STALE_MS = 30 * 60_000;
/** Loaded on either side of an open snippet, so stepping through them is instant. */
const NEIGHBOR_REACH = 3;

/** Equal filters give equal keys: no empty fields, and tags in one order. */
const filterKey = ({ q, language, tags, ids }: SnippetFilter): SnippetFilter => ({
  ...(q && { q }),
  ...(language && { language }),
  ...(tags?.length && { tags: [...tags].sort() }),
  ...(ids && { ids: [...ids].sort((a, b) => a - b) }),
});

export const snippetKeys = {
  all: ['snippets'] as const,
  lists: () => [...snippetKeys.all, 'list'] as const,
  list: (filter: SnippetFilter) => [...snippetKeys.lists(), filterKey(filter)] as const,
  details: () => [...snippetKeys.all, 'detail'] as const,
  detail: (id: SnippetId) => [...snippetKeys.details(), id] as const,
  facets: (filter: SnippetFilter) => [...snippetKeys.all, 'facets', filterKey(filter)] as const,
  neighbors: (id: SnippetId) => [...snippetKeys.all, 'neighbors', id] as const,
};

/** How every list lives in the cache. */
export type SnippetListData = InfiniteData<SnippetPage, SnippetId | null>;

export const listSnippets = (data: SnippetListData | undefined): Snippet[] =>
  data?.pages.flatMap((page) => page.snippets) ?? [];

/** A list, page by page: `fetchNextPage` adds the next one. */
export const useSnippets = (filter: SnippetFilter, { enabled = true } = {}) => useInfiniteQuery({
  queryKey: snippetKeys.list(filter),
  queryFn: ({ pageParam }) => fetchSnippetPage(filter, { cursor: pageParam }),
  initialPageParam: null as SnippetId | null,
  getNextPageParam: (lastPage) => lastPage.nextCursor,
  staleTime: STALE_MS,
  enabled,
});

/** Languages and tags with their counts, within the given language and tags. */
export const useFacets = (filter: Pick<SnippetFilter, 'language' | 'tags'> = {}) => useQuery({
  queryKey: snippetKeys.facets(filter),
  queryFn: () => fetchFacets(filter),
  staleTime: STALE_MS,
  placeholderData: keepPreviousData,
});

export type SnippetNeighbors = {
  /** The next older snippet. */
  prevId: SnippetId | null;
  /** The next newer one. */
  nextId: SnippetId | null;
};

const NO_NEIGHBORS: SnippetNeighbors = { prevId: null, nextId: null };

export const useSnippetNeighbors = (currentId: SnippetId | null): SnippetNeighbors => {
  const queryClient = useQueryClient();

  const { data = NO_NEIGHBORS } = useQuery({
    queryKey: snippetKeys.neighbors(currentId ?? 0),
    enabled: currentId !== null,
    staleTime: STALE_MS,
    queryFn: async (): Promise<SnippetNeighbors> => {
      const around = { cursor: currentId, limit: NEIGHBOR_REACH };
      const [older, newer] = await Promise.all([
        fetchSnippetPage({}, { ...around, order: 'desc' }),
        fetchSnippetPage({}, { ...around, order: 'asc' }),
      ]);

      [...older.snippets, ...newer.snippets].forEach((snippet) => {
        queryClient.setQueryData<Snippet>(snippetKeys.detail(snippet.id), (known) => known ?? snippet);
      });

      // The ones in between know both their sides now. They count as stale, so opening one still looks further.
      const run = [...older.snippets.map(({ id }) => id).reverse(), currentId ?? 0, ...newer.snippets.map(({ id }) => id)];
      run.slice(1, -1).forEach((id, index) => {
        if (id === currentId) return;
        queryClient.setQueryData<SnippetNeighbors>(
          snippetKeys.neighbors(id),
          (known) => known ?? { prevId: run[index], nextId: run[index + 2] },
          { updatedAt: 1 },
        );
      });

      return { prevId: older.snippets[0]?.id ?? null, nextId: newer.snippets[0]?.id ?? null };
    },
  });

  return data;
};

export const useSnippet = (id: SnippetId | null) => {
  const queryClient = useQueryClient();
  const findInLists = () => queryClient.getQueryCache()
    .findAll({ queryKey: snippetKeys.lists() })
    .map(({ state }) => ({
      snippet: listSnippets(state.data as SnippetListData | undefined).find((snippet) => snippet.id === id),
      updatedAt: state.dataUpdatedAt,
    }))
    .find(({ snippet }) => snippet);

  return useQuery({
    queryKey: snippetKeys.detail(id ?? 0),
    enabled: id !== null,
    staleTime: STALE_MS,
    initialData: () => findInLists()?.snippet,
    initialDataUpdatedAt: () => findInLists()?.updatedAt,
    queryFn: () => get<Snippet>(`snippets/${id}`),
  });
};
