import {
  useCallback, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState, type RefObject,
} from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { GlassButton, GlassPanel } from 'glass-design-system';
import type { Snippet as SnippetRecord, SnippetFormValues, SnippetId } from '../types';
import Finder, { type FinderHandle } from '../components/Finder';
import { SearchWordsContext } from '../components/code/useSearchHits';
import { SpinFigure } from '../components/Spinner';
import SnippetForm from '../components/SnippetForm';
import Modal from '../components/Modal';
import { ThemeContext } from '../contexts/themeContext';
import { snippetKeys, useFacets, useSnippet } from '../hooks/react-query';
import { get } from '../utils/api';
import { listUrl } from '../utils/listUrl';
import { searchWords } from '../utils/searchSnippets';
import Toast from '../components/Toast';
import { type SnippetLayout } from '../config';
import { useFavorites } from '../hooks/useFavorites';
import { useDeleteSnippetMutation, useUpdateSnippetMutation } from '../hooks/useSnippetMutations';
import LoadMore from './snippets/LoadMore';
import ResultsBar from './snippets/ResultsBar';
import SnippetLayouts from './snippets/SnippetLayouts';
import TagShelf from './snippets/TagShelf';
import useSnippetFilter from './snippets/useSnippetFilter';
import useSnippetKeys, { focusSnippet } from './snippets/useSnippetKeys';
import useSnippetResults from './snippets/useSnippetResults';
import {
  describeFilter,
  getSnippetEmptyStateMessage,
  getStoredSnippetLayout,
  markSnippetsLoaded,
  resetSnippetsLoaded,
} from './snippets/snippetLayoutUtils';

type Props = {
  searchbarRef?: RefObject<FinderHandle | null>;
  initialLanguage?: string;
};

export const _resetSnippetsLoaded = resetSnippetsLoaded;

const MOBILE_QUERY = '(max-width: 767px)';

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);

  useEffect(() => {
    const mediaQuery = window.matchMedia(MOBILE_QUERY);
    const handleChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return isMobile;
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
  const lastEditingIdRef = useRef<SnippetId | null>(null);
  const [editingId, setEditingId] = useState<SnippetId | null>(null);
  const [layout, setLayout] = useState<SnippetLayout>(getStoredSnippetLayout);
  const isMobile = useIsMobile();
  // What a failed save was trying to store: the form keeps it until it is closed.
  const [draft, setDraft] = useState<SnippetRecord | null>(null);
  const [capturedEditError, setCapturedEditError] = useState<string | null>(null);

  const language = initialLanguage ?? null;
  const {
    query, setQuery, tags, tagUrl, languageUrl,
  } = useSnippetFilter(language);
  const results = useSnippetResults({ language, tags, query });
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
  const markedWords = useMemo(() => searchWords(query).filter((word) => word.length > 1), [query]);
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
    queryClient.prefetchQuery({
      queryKey: snippetKeys.detail(id),
      queryFn: () => get<SnippetRecord>(`snippets/${id}`),
      staleTime: 60_000,
    });
  }, [queryClient]);

  const { data: editingSnippetData, error: editingSnippetError } = useSnippet(editingId);
  const {
    mutate: removeSnippet,
    error: deleteError,
    reset: resetDelete,
  } = useDeleteSnippetMutation();
  const {
    mutate: updateSnippetMutation,
    error: updateError,
    reset: resetUpdate,
  } = useUpdateSnippetMutation({
    onMutate: () => {
      lastEditingIdRef.current = editingId;
      setEditingId(null);
      setDraft(null);
    },
    onError: (attempted) => {
      setDraft(attempted);
      setEditingId(lastEditingIdRef.current);
    },
  });

  useEffect(() => {
    if (editingSnippetError instanceof Error) {
      setCapturedEditError(editingSnippetError.message);
      setEditingId(null);
    }
  }, [editingSnippetError]);

  const handleLayoutChange = (nextLayout: SnippetLayout) => {
    setLayout(nextLayout);
    window.localStorage.setItem('snippetLayout', nextLayout);
  };

  const closeModal = () => {
    setEditingId(null);
    setDraft(null);
    resetUpdate();
    setCapturedEditError(null);
  };

  const updateSnippet = (formValues: SnippetFormValues) => {
    if (!editingSnippetData) {
      return;
    }

    updateSnippetMutation({ ...editingSnippetData, ...formValues });
  };

  const renderResults = () => {
    if (snippets.length > 0) {
      return (
        <SearchWordsContext.Provider value={markedWords}>
          <SnippetLayouts
            snippets={snippets}
            layout={isMobile ? 'stream' : layout}
            actions={{
              theme,
              isFavorite,
              onDelete: removeSnippet,
              onEdit: setEditingId,
              onToggleFavorite: toggleFavorite,
              onFilterLanguage: (chosen) => navigate(languageUrl(chosen)),
              prefetch,
              tagUrl,
              activeTags: tags,
            }}
          />
        </SearchWordsContext.Provider>
      );
    }

    if (results.isPending) {
      return (
        <div className="results-empty">
          <SpinFigure />
        </div>
      );
    }

    if (error) {
      return (
        <div className="results-empty">
          <p>The archive did not load.</p>
          <GlassButton size="sm" onClick={() => { void results.refetch(); }}>Try again</GlassButton>
        </div>
      );
    }

    if (!isFiltered) {
      return <p className="results-empty">{getSnippetEmptyStateMessage(language)}</p>;
    }

    return (
      <div className="results-empty">
        <p>{describeFilter({ language, tags, query: query.trim() })}</p>
        <div className="results-empty__actions">
          {query && (
            <GlassButton size="sm" onClick={() => { setQuery(''); focusSearch(); }}>Clear search</GlassButton>
          )}
          {tags.length > 0 && (
            <GlassButton size="sm" onClick={() => navigate(listUrl({ language }))}>Clear all filters</GlassButton>
          )}
        </div>
      </div>
    );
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

      {renderResults()}

      {results.hasMore && results.total !== null && (
        <LoadMore
          shown={snippets.length}
          total={results.total}
          isLoading={results.isLoadingMore}
          hasFailed={results.loadMoreFailed}
          onLoadMore={loadMore}
        />
      )}

      {editingId !== null && (
        <Modal closeModal={closeModal}>
          {editingSnippetData ? (
            <SnippetForm
              defaultValues={draft ?? editingSnippetData}
              isEditing
              onSubmit={updateSnippet}
              closeModal={closeModal}
            />
          ) : (
            <GlassPanel padding="none" intensity="medium" className="flex min-h-[12rem] items-center justify-center p-8">
              <div className="relative z-10">
                <SpinFigure />
              </div>
            </GlassPanel>
          )}
        </Modal>
      )}

      {error instanceof Error && !results.loadMoreFailed && (
        <Toast
          variant="error"
          message={`Could not load snippets: ${error.message}`}
          onDismiss={() => {
            /* query manages its own error state */
          }}
        />
      )}
      {deleteError instanceof Error && (
        <Toast
          variant="error"
          message="Delete failed — snippet was restored"
          onDismiss={resetDelete}
        />
      )}
      {capturedEditError && (
        <Toast
          variant="error"
          message={`Could not load snippet: ${capturedEditError}`}
          onDismiss={() => setCapturedEditError(null)}
        />
      )}
      {updateError instanceof Error && (
        <Toast
          variant="error"
          message={`Save failed: ${updateError.message}`}
          onDismiss={resetUpdate}
        />
      )}
    </section>
  );
};

export default Snippets;
