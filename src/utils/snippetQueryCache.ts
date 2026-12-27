import { QueryClient, QueryKey } from '@tanstack/react-query';
import { listSnippets, snippetKeys, type SnippetListData } from '../hooks/react-query';
import { Snippet, SnippetId } from '../types';

export type SnippetListSnapshot = Array<[QueryKey, SnippetListData | undefined]>;

/** Every snippet that some list has loaded, newest first. */
export const cachedSnippets = (queryClient: QueryClient): Snippet[] => {
  const byId = new Map<SnippetId, Snippet>();
  queryClient.getQueriesData<SnippetListData>({ queryKey: snippetKeys.lists() }).forEach(([, list]) => {
    listSnippets(list).forEach((snippet) => byId.set(snippet.id, snippet));
  });

  return [...byId.values()].sort((a, b) => b.id - a.id);
};

export const snapshotSnippetLists = async (queryClient: QueryClient): Promise<SnippetListSnapshot> => {
  await queryClient.cancelQueries({ queryKey: snippetKeys.lists() });
  return queryClient.getQueriesData<SnippetListData>({ queryKey: snippetKeys.lists() });
};

export const restoreSnippetLists = (
  queryClient: QueryClient,
  previousSnippets?: SnippetListSnapshot,
): void => {
  previousSnippets?.forEach(([queryKey, snippets]) => {
    queryClient.setQueryData(queryKey, snippets);
  });
};

export type SnippetDetailSnapshot = [QueryKey, Snippet | undefined];

export const snapshotAndPatchSnippet = async (
  queryClient: QueryClient,
  updated: Snippet,
): Promise<{ lists: SnippetListSnapshot; detail: SnippetDetailSnapshot }> => {
  await queryClient.cancelQueries({ queryKey: snippetKeys.lists() });
  await queryClient.cancelQueries({ queryKey: snippetKeys.detail(updated.id) });

  const lists = queryClient.getQueriesData<SnippetListData>({ queryKey: snippetKeys.lists() });
  const detailKey = snippetKeys.detail(updated.id);
  const detail: SnippetDetailSnapshot = [detailKey, queryClient.getQueryData<Snippet>(detailKey)];

  // Patch list caches
  queryClient.setQueriesData<SnippetListData>({ queryKey: snippetKeys.lists() }, (list) => list && ({
    ...list,
    pages: list.pages.map((page) => ({
      ...page,
      snippets: page.snippets.map((snippet) => (snippet.id === updated.id ? updated : snippet)),
    })),
  }));

  // Patch detail cache
  queryClient.setQueryData(detailKey, updated);

  return { lists, detail };
};

export const restoreSnippetDetail = (queryClient: QueryClient, snapshot: SnippetDetailSnapshot): void => {
  queryClient.setQueryData(snapshot[0], snapshot[1]);
};

export const removeSnippetFromLists = (queryClient: QueryClient, snippetId: SnippetId): void => {
  queryClient.setQueriesData<SnippetListData>({ queryKey: snippetKeys.lists() }, (list) => {
    if (!listSnippets(list).some(({ id }) => id === snippetId)) return list;

    return list && {
      ...list,
      pages: list.pages.map(({ snippets, total, ...page }) => ({
        ...page,
        snippets: snippets.filter(({ id }) => id !== snippetId),
        total: total - 1,
      })),
    };
  });
};

export const invalidateSnippetQueries = (queryClient: QueryClient) => {
  return queryClient.invalidateQueries({ queryKey: snippetKeys.all });
};

/**
 * After a delete from the snippet's own page: that page is still on screen, so asking
 * for the snippet again would only fail, and hold up the way back to the list.
 */
export const forgetSnippet = async (queryClient: QueryClient, snippetId: SnippetId): Promise<void> => {
  removeSnippetFromLists(queryClient, snippetId);
  await queryClient.invalidateQueries({ queryKey: snippetKeys.all, refetchType: 'none' });
};
