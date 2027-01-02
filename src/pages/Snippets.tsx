import {
  useCallback, useContext, useDeferredValue, useEffect, useImperativeHandle, useMemo, useRef, useState, type RefObject,
} from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import type { Snippet as SnippetRecord, SnippetId } from '../types';
import Finder, { type FinderHandle } from '../components/Finder';
import useMediaQuery from '../hooks/useMediaQuery';
import SnippetEditor from '../components/SnippetEditor';
import { ThemeContext } from '../contexts/themeContext';
import { snippetKeys, useFacets } from '../hooks/react-query';
import { get } from '../utils/api';
import { listUrl } from '../utils/listUrl';
import { searchWords } from '../utils/searchSnippets';
import ErrorToast from '../components/ErrorToast';
import { type SnippetLayout } from '../config';
import { useFavorites } from '../hooks/useFavorites';
import { useDeleteSnippetMutation } from '../hooks/useSnippetMutations';
import EmptyResults from './snippets/EmptyResults';
import LoadMore from './snippets/LoadMore';
import ResultCards from './snippets/ResultCards';
import ResultsBar from './snippets/ResultsBar';
import TagShelf from './snippets/TagShelf';
import useSnippetFilter, { toggleTag } from './snippets/useSnippetFilter';
import useSnippetKeys, { focusSnippet } from './snippets/useSnippetKeys';
import useSnippetResults from './snippets/useSnippetResults';
import {
  getStoredSnippetLayout,
  markSnippetsLoaded,
} from './snippets/snippetLayoutUtils';

type Props = {
  searchbarRef?: RefObject<FinderHandle | null>;
  initialLanguage?: string;
};

const Snippets = ({ searchbarRef, initialLanguage }: Props) => {
  const navigate = useNavigate();
  const { search } = useLocation();
  const navigationType = useNavigationType();
  const queryClient = useQueryClient();
  const { theme } = useContext(ThemeContext);
  const { isFavorite, toggle: toggleFavorite } = useFavorites();
  const sectionRef = useRef<HTMLElement>(null);
  const countRef = useRef<HTMLParagraphElement>(null);
  const finderRef = useRef<FinderHandle>(null);
  const [editingId, setEditingId] = useState<SnippetId | null>(null);
  const [layout, setLayout] = useState<SnippetLayout>(getStoredSnippetLayout);
  const isMobile = useMediaQuery('(max-width: 767px)');
  // One column is all a phone has room for.
  const shownLayout = isMobile ? 'stream' : layout;

  const language = initialLanguage ?? null;
  const {
    query, setQuery, tags, tagUrl, languageUrl,
  } = useSnippetFilter(language);
  // The field shows each letter at once; the cards follow as soon as there is time.
  const shownQuery = useDeferredValue(query);
  const results = useSnippetResults({ language, tags, query: shownQuery });
  const { snippets, error, loadMore } = results;
  // The whole archive, and what is left of it within the chosen language and tags.
  const { data: everything } = useFacets();
  const { data: facets } = useFacets({ language: language ?? undefined, tags });
  const unfilteredTotal = everything && (language
    ? everything.languages.find((entry) => entry.language === language)?.count ?? 0
    : everything.total);
  const furtherTags = useMemo(
    () => facets?.tags.filter(({ tag }) => !tags.includes(tag)) ?? [],
    [facets, tags],
  );
  // A single letter is everywhere: marking it would only add noise.
  const markedWords = useMemo(() => searchWords(shownQuery).filter((word) => word.length > 1), [shownQuery]);
  const isFiltered = Boolean(query.trim()) || tags.length > 0;

  const focusSearch = useCallback(() => finderRef.current?.focus(), []);
  useImperativeHandle(searchbarRef, () => ({ focus: focusSearch }), [focusSearch]);
  useSnippetKeys(focusSearch);

  useEffect(() => {
    if (snippets.length > 0) {
      markSnippetsLoaded();
    }
  }, [snippets.length]);

  // Another filter is another list: show it from the top, unless Back is restoring a position.
  // The address tells, as the navigation type goes with it: the text is a step ahead of both.
  const lastSearch = useRef(search);
  useEffect(() => {
    if (lastSearch.current === search) return;
    lastSearch.current = search;
    if (navigationType === 'POP') return;

    const top = sectionRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) window.scrollBy({ top, behavior: 'instant' });
    // The tag that was pressed is gone from where it was: carry on from the results.
    if (document.activeElement === document.body) countRef.current?.focus({ preventScroll: true });
  }, [search, navigationType]);

  const prefetch = useCallback((id: SnippetId) => {
    // Never rejects: a failure is kept in the cache for the page that asks.
    void queryClient.prefetchQuery({
      queryKey: snippetKeys.detail(id),
      queryFn: () => get<SnippetRecord>(`snippets/${id}`),
      staleTime: 60_000,
    });
  }, [queryClient]);

  const {
    mutate: removeSnippet,
    error: deleteError,
    reset: resetDelete,
  } = useDeleteSnippetMutation();

  const cardTagUrl = useCallback(
    (tag: string) => listUrl({ language, q: shownQuery, tags: toggleTag(tags, tag) }),
    [language, shownQuery, tags],
  );
  const filterLanguage = useCallback(
    (chosen: string) => navigate(listUrl({ language: chosen, q: shownQuery, tags })),
    [navigate, shownQuery, tags],
  );
  const cardActions = useMemo(() => ({
    theme,
    isFavorite,
    onDelete: removeSnippet,
    onEdit: setEditingId,
    onToggleFavorite: toggleFavorite,
    onFilterLanguage: filterLanguage,
    prefetch,
    tagUrl: cardTagUrl,
    activeTags: tags,
  }), [theme, isFavorite, removeSnippet, toggleFavorite, filterLanguage, prefetch, cardTagUrl, tags]);

  const handleLayoutChange = (nextLayout: SnippetLayout) => {
    setLayout(nextLayout);
    window.localStorage.setItem('snippetLayout', nextLayout);
  };

  return (
    <section ref={sectionRef} className="archive" aria-label="Snippets">
      <Finder
        ref={finderRef}
        query={query}
        onQueryChange={setQuery}
        tags={tags}
        tagUrl={tagUrl}
        onRemoveTag={(tag) => navigate(tagUrl(tag))}
        languages={facets?.languages ?? []}
        activeLanguage={language}
        languageUrl={languageUrl}
        total={facets?.total ?? 0}
        onEnterResults={() => focusSnippet(0)}
      />

      <TagShelf tags={furtherTags} tagUrl={tagUrl} />

      <ResultsBar
        ref={countRef}
        found={isFiltered ? results.total : null}
        total={unfilteredTotal ?? results.total}
        isSearching={isFiltered && results.isPending}
        layout={layout}
        onLayoutChange={isMobile ? undefined : handleLayoutChange}
      />

      {snippets.length > 0 ? (
        <ResultCards snippets={snippets} layout={shownLayout} words={markedWords} actions={cardActions} />
      ) : (
        <EmptyResults
          isPending={results.isPending}
          hasFailed={Boolean(error)}
          language={language}
          tags={tags}
          query={query}
          onRetry={() => { void results.refetch(); }}
          onClearSearch={() => { setQuery(''); focusSearch(); }}
          onClearAll={() => navigate(listUrl({ language }))}
        />
      )}

      {results.hasMore && results.total !== null && (
        <LoadMore
          shown={snippets.length}
          total={results.total}
          isLoading={results.isLoadingMore}
          hasFailed={results.loadMoreFailed}
          onLoadMore={loadMore}
        />
      )}

      <SnippetEditor snippetId={editingId} onSnippetIdChange={setEditingId} />

      <ErrorToast
        message={error && !results.loadMoreFailed ? `Could not load snippets: ${error.message}` : null}
      />
      <ErrorToast
        message={deleteError && 'Delete failed — snippet was restored'}
        onDismiss={resetDelete}
      />
    </section>
  );
};

export default Snippets;
