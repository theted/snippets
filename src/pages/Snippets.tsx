import {
  useCallback, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState, type RefObject,
} from 'react';
import {
  useLocation, useNavigate, useNavigationType, useSearchParams,
} from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { GlassButton, GlassPanel } from 'glass-design-system';
import type { Snippet as SnippetRecord, SnippetFormValues, SnippetId } from '../types';
import Finder, { type FinderHandle } from '../components/Finder';
import { SpinFigure } from '../components/Spinner';
import SnippetForm from '../components/SnippetForm';
import Modal from '../components/Modal';
import { ThemeContext } from '../contexts/themeContext';
import { snippetKeys, useSnippet, useSnippets } from '../hooks/react-query';
import { formatCountLabel } from '../utils/formatters';
import { getLanguageLabel } from '../utils/language';
import { countLanguages, searchSnippets } from '../utils/searchSnippets';
import Toast from '../components/Toast';
import { type SnippetLayout } from '../config';
import { useFavorites } from '../hooks/useFavorites';
import { useDeleteSnippetMutation, useUpdateSnippetMutation } from '../hooks/useSnippetMutations';
import SnippetLayoutToggle from './snippets/SnippetLayoutToggle';
import SnippetLayouts from './snippets/SnippetLayouts';
import useSnippetKeys, { focusSnippet } from './snippets/useSnippetKeys';
import {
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
const NO_SNIPPETS: SnippetRecord[] = [];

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
  const queryClient = useQueryClient();
  const { theme } = useContext(ThemeContext);
  const { isFavorite, toggle: toggleFavorite } = useFavorites();
  const finderRef = useRef<FinderHandle>(null);
  const lastEditingIdRef = useRef<SnippetId | null>(null);
  const [editingId, setEditingId] = useState<SnippetId | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [layout, setLayout] = useState<SnippetLayout>(getStoredSnippetLayout);
  const isMobile = useIsMobile();
  // What a failed save was trying to store: the form keeps it until it is closed.
  const [draft, setDraft] = useState<SnippetRecord | null>(null);
  const [capturedEditError, setCapturedEditError] = useState<string | null>(null);

  // The field owns the text: the router applies URL changes in a transition, which
  // drops keystrokes from a controlled input. The URL only keeps a copy.
  const [query, setQueryText] = useState(() => searchParams.get('q') ?? '');
  const { key: locationKey } = useLocation();
  const navigationType = useNavigationType();

  // Typing replaces the history entry; anything else (Back, a link) brings its own search.
  useEffect(() => {
    if (navigationType !== 'REPLACE') setQueryText(searchParams.get('q') ?? '');
  }, [locationKey, navigationType, searchParams]);

  const languageFilter = initialLanguage ?? null;
  const effectiveLayout: SnippetLayout = isMobile ? 'stream' : layout;
  // Every snippet is already here, so filtering happens as you type.
  const snippetsQuery = useSnippets({});
  const snippets = snippetsQuery.data ?? NO_SNIPPETS;
  const error = snippetsQuery.error;
  const languages = useMemo(() => countLanguages(snippets), [snippets]);
  const inLanguage = useMemo(
    () => (languageFilter
      ? snippets.filter((snippet) => snippet.language === languageFilter)
      : snippets),
    [snippets, languageFilter],
  );
  const visible = useMemo(() => searchSnippets(inLanguage, query), [inLanguage, query]);

  const focusSearch = useCallback(() => finderRef.current?.focus(), []);
  useImperativeHandle(searchbarRef, () => ({ focus: focusSearch }), [focusSearch]);
  useSnippetKeys(focusSearch);

  useEffect(() => {
    if (snippets.length > 0) {
      markSnippetsLoaded();
    }
  }, [snippets.length]);

  const prefetch = (id: SnippetId) => {
    queryClient.prefetchQuery({
      queryKey: snippetKeys.detail(id),
      queryFn: () => import('../utils/api').then(({ get }) => get<SnippetRecord>(`snippets/${id}`)),
      staleTime: 60_000,
    });
  };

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

  const setQuery = (value: string) => {
    setQueryText(value);
    setSearchParams(value ? { q: value } : {}, { replace: true });
  };

  const closeModal = () => {
    setEditingId(null);
    setDraft(null);
    resetUpdate();
    setCapturedEditError(null);
  };

  const onFilterLanguage = (language: string) => {
    navigate({ pathname: `/language/${encodeURIComponent(language)}`, search: query ? `?q=${encodeURIComponent(query)}` : '' });
  };

  const updateSnippet = (formValues: SnippetFormValues) => {
    if (!editingSnippetData) {
      return;
    }

    updateSnippetMutation({ ...editingSnippetData, ...formValues });
  };

  const renderResults = () => {
    if (snippetsQuery.isPending) {
      return (
        <div className="results-empty">
          <SpinFigure />
        </div>
      );
    }

    if (snippets.length === 0 && error) {
      return (
        <div className="results-empty">
          <p>The archive did not load.</p>
          <GlassButton size="sm" onClick={() => { void snippetsQuery.refetch(); }}>Try again</GlassButton>
        </div>
      );
    }

    if (inLanguage.length === 0) {
      return <p className="results-empty">{getSnippetEmptyStateMessage(languageFilter)}</p>;
    }

    if (visible.length === 0) {
      return (
        <div className="results-empty">
          <p>
            Nothing matches &ldquo;{query}&rdquo;
            {languageFilter ? ` in ${getLanguageLabel(languageFilter)}` : ''}.
          </p>
          <GlassButton size="sm" onClick={() => { setQuery(''); focusSearch(); }}>Clear search</GlassButton>
        </div>
      );
    }

    return (
      <SnippetLayouts
        snippets={visible}
        layout={effectiveLayout}
        onDelete={removeSnippet}
        onEdit={setEditingId}
        theme={theme}
        isFavorite={isFavorite}
        onToggleFavorite={toggleFavorite}
        onFilterLanguage={onFilterLanguage}
        prefetch={prefetch}
      />
    );
  };

  return (
    <section className="archive" aria-label="Snippets">
      <Finder
        ref={finderRef}
        query={query}
        onQueryChange={setQuery}
        languages={languages}
        activeLanguage={languageFilter}
        total={snippets.length}
        onEnterResults={() => focusSnippet(0)}
      />

      <div className="results-bar">
        <p className="results-bar__count" role="status">
          {query
            ? `${visible.length} of ${formatCountLabel(inLanguage.length, 'snippet')}`
            : formatCountLabel(inLanguage.length, 'snippet')}
        </p>
        <p className="results-bar__keys">
          <kbd>j</kbd> <kbd>k</kbd> move <kbd>c</kbd> copy <kbd>Enter</kbd> open
        </p>
        {!isMobile && <SnippetLayoutToggle layout={layout} onChange={handleLayoutChange} />}
      </div>

      {renderResults()}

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

      {error instanceof Error && (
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
