import { useContext, useEffect, useState, useTransition } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ThemeContext } from '../contexts/themeContext';
import { useSnippet, useSnippetNeighbors } from '../hooks/react-query';
import type { SnippetId } from '../types';
import { useFavorites } from '../hooks/useFavorites';
import { listUrl } from '../utils/listUrl';
import Snippet from '../components/Snippet';
import SnippetEditor from '../components/SnippetEditor';
import SpinFigure from '../components/SpinFigure';
import ErrorToast from '../components/ErrorToast';
import SnippetPageToolbar from './snippet-page/SnippetPageToolbar';
import useDeleteFromPage from './snippet-page/useDeleteFromPage';
import useSnippetPageNavigation from './snippet-page/useSnippetPageNavigation';
import {
  getSnippetDetailWidth,
  snippetPageClasses,
} from './snippet-page/snippetPageUtils';

const parseSnippetId = (id: string | undefined): SnippetId | null => {
  const parsedId = Number(id);

  return Number.isFinite(parsedId) ? parsedId : null;
};

const SnippetPage = () => {
  const { id } = useParams<{ id: string }>();
  const snippetId = parseSnippetId(id);
  const { theme } = useContext(ThemeContext);
  const navigate = useNavigate();
  const [editingId, setEditingId] = useState<SnippetId | null>(null);
  const isEditing = editingId !== null;
  const [, startTransition] = useTransition();
  const { isFavorite, toggle: toggleFavorite } = useFavorites();

  const { data: snippet, isPending, error } = useSnippet(snippetId);
  const { prevId, nextId } = useSnippetNeighbors(snippetId);
  const {
    contentRef,
    enterClass,
    linkCopied,
    copyLink,
    navigateBack,
    navigateTo,
  } = useSnippetPageNavigation({
    isEditing,
    prevId,
    nextId,
    navigate,
    startTransition,
  });
  const {
    mutate: deleteSnippet,
    error: deleteError,
    reset: resetDelete,
  } = useDeleteFromPage(snippetId, contentRef, navigate);

  useEffect(() => {
    if (snippet) {
      document.title = `${snippet.title} · Snippets`;
    }

    return () => {
      document.title = 'Snippets';
    };
  }, [snippet]);

  const handleFilterLanguage = (language: string) => {
    navigate(listUrl({ language }));
  };

  return (
    <div className="App">
      <div className={snippetPageClasses.shell}>
        <SnippetPageToolbar
          linkCopied={linkCopied}
          prevId={prevId}
          nextId={nextId}
          onBack={() => {
            navigateBack();
          }}
          onCopyLink={() => {
            void copyLink();
          }}
          onNavigatePrev={() => {
            if (prevId !== null) {
              navigateTo(prevId, 'prev');
            }
          }}
          onNavigateNext={() => {
            if (nextId !== null) {
              navigateTo(nextId, 'next');
            }
          }}
        />

        <div ref={contentRef} data-snippet-id={snippetId ?? undefined} className={`${snippetPageClasses.contentWrap} ${enterClass}`}>
          {isPending && (
            <div className="flex min-h-[40vh] items-center justify-center">
              <SpinFigure />
            </div>
          )}

          {snippet && (
            <div style={{ width: getSnippetDetailWidth(snippet.content) }}>
              <Snippet
                id={snippet.id}
                title={snippet.title}
                content={snippet.content}
                description={snippet.description}
                language={snippet.language}
                tags={snippet.tags}
                userId={snippet.userId}
                onDelete={() => deleteSnippet()}
                onEdit={setEditingId}
                theme={theme}
                forceAutoSize
                isFavorite={isFavorite(snippet.id)}
                onToggleFavorite={toggleFavorite}
                onFilterLanguage={handleFilterLanguage}
              />
            </div>
          )}
        </div>
      </div>

      <SnippetEditor snippetId={editingId} onSnippetIdChange={setEditingId} />

      <ErrorToast message={error ? `Could not load snippet: ${error.message}` : null} />
      <ErrorToast message={deleteError && `Delete failed: ${deleteError.message}`} onDismiss={resetDelete} />
    </div>
  );
};

export default SnippetPage;
