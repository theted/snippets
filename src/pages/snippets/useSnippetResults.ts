import { useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { listSnippets, useSnippets } from '../../hooks/react-query';
import { useSettled } from '../../hooks/useSettled';
import { filterSnippets } from '../../utils/searchSnippets';
import { cachedSnippets } from '../../utils/snippetQueryCache';

/** How long typing has to pause before the API is asked. */
const SEARCH_PAUSE_MS = 200;

type Params = {
  language: string | null;
  tags: string[];
  query: string;
};

/**
 * The snippets for a filter, page by page. A search shows matches among the ones already
 * loaded at once, while you type. When that is all of them it is the whole answer;
 * otherwise the one from the API takes its place.
 */
const useSnippetResults = ({ language, tags, query }: Params) => {
  const queryClient = useQueryClient();
  const q = query.trim();
  const isSettled = useSettled(q, SEARCH_PAUSE_MS) === q;
  const filter = useMemo(() => ({ language: language ?? undefined, tags, q }), [language, tags, q]);

  const unsearched = useSnippets({ ...filter, q: '' });
  const asksApi = q !== '' && !(unsearched.data && !unsearched.hasNextPage);
  // A search that was made before, as on Back, is there without waiting for the pause.
  const searched = useSnippets(filter, { enabled: asksApi && isSettled });
  const list = asksApi ? searched : unsearched;

  const { data, error } = list;
  const snippets = useMemo(
    () => filterSnippets(data ? listSnippets(data) : cachedSnippets(queryClient), data && asksApi ? {} : filter),
    [data, asksApi, filter, queryClient],
  );
  const total = data?.pages.at(-1)?.total ?? null;

  return {
    snippets,
    /** Null until the API has answered. */
    total: q && !asksApi ? snippets.length : total,
    isPending: !data && !error,
    error,
    refetch: list.refetch,
    hasMore: list.hasNextPage,
    loadMore: list.fetchNextPage,
    isLoadingMore: list.isFetchingNextPage,
    loadMoreFailed: list.isFetchNextPageError,
  };
};

export default useSnippetResults;
