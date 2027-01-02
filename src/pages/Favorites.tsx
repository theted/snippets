/* eslint-disable max-len */
import React, { useContext, useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { GlassButton } from 'glass-design-system';
import Icon from '../components/Icon';
import Kicker from '../components/Kicker';
import { ThemeContext } from '../contexts/themeContext';
import { useFavorites } from '../hooks/useFavorites';
import { listSnippets, useSnippets } from '../hooks/react-query';
import type { SnippetId } from '../types';
import { useDeleteSnippetMutation } from '../hooks/useSnippetMutations';
import Snippet from '../components/Snippet';
import SnippetEditor from '../components/SnippetEditor';
import { SpinFigure } from '../components/Spinner';
import ErrorToast from '../components/ErrorToast';
import { computeCardWidth } from '../utils/snippetLayout';
import LoadMore from './snippets/LoadMore';

const classes = {
  shell: 'relative z-1 mx-auto w-full max-w-[100rem] px-[clamp(1.25rem,4vw,4rem)] py-[clamp(2rem,5vw,4rem)]',
};


const Favorites: React.FC = () => {
  const { theme, autoSize } = useContext(ThemeContext);
  const gridRef = useRef<HTMLDivElement>(null);
  const { favorites, isFavorite, toggle: toggleFavorite } = useFavorites();
  const [editingId, setEditingId] = useState<SnippetId | null>(null);

  // Asked for once: taking a star away hides that one without loading the rest again.
  const [ids] = useState(favorites);
  const list = useSnippets({ ids }, { enabled: ids.length > 0 });
  const isPending = ids.length > 0 && list.isPending;
  const favoriteSnippets = listSnippets(list.data).filter(({ id }) => isFavorite(id));

  const { mutate: removeSnippet, error: deleteError, reset: resetDelete } = useDeleteSnippetMutation();

  return (
    <div className="App">
      <div className={classes.shell}>
        <GlassButton as={Link} to="/" size="md">
          <Icon name="home" style={{ fontSize: '0.85em' }} />
          Back to archive
        </GlassButton>

        <header className="mt-12 md:mt-16">
          <Kicker>Your collection</Kicker>
          <h1 className="mt-3 font-[var(--font-display)] text-5xl font-[250] tracking-[-0.06em] text-[var(--color-text)] md:text-6xl lg:text-7xl">
            Favorites
          </h1>
          {favorites.length > 0 && (
            <p className="mt-3 text-sm text-[var(--color-text-muted)]">
              {favorites.length} saved {favorites.length === 1 ? 'snippet' : 'snippets'}
            </p>
          )}
        </header>

        <div className="mt-12 md:mt-16">
          {isPending ? (
            <div className="flex min-h-[30vh] items-center justify-center">
              <SpinFigure />
            </div>
          ) : favoriteSnippets.length === 0 ? (
            <div className="flex min-h-[30vh] flex-col items-center justify-center gap-4 text-center">
              <Icon name="star-empty" className="text-4xl text-[var(--color-text-subtle)]" />
              <p className="text-[var(--color-text-muted)]">No favorites yet.</p>
              <p className="text-sm text-[var(--color-text-subtle)]">
                Save snippets from the archive using the{' '}
                <span className="font-semibold text-[var(--color-text-muted)]">Save</span> button.
              </p>
            </div>
          ) : (
            <div
              ref={gridRef}
              className={autoSize ? 'flex flex-wrap items-start gap-8 md:gap-10' : 'flex flex-col gap-14 md:gap-20'}
            >
              {favoriteSnippets.map((snippet, index) => (
                <div
                  key={snippet.id}
                  className="snippet-stream-item"
                  style={autoSize ? {
                    '--item-index': index,
                    width: `min(${computeCardWidth(snippet.content)}px, 100%)`,
                    flexShrink: 0,
                    transition: `width 0.5s cubic-bezier(0.4,0,0.2,1) ${index * 22}ms`,
                  } as React.CSSProperties : { '--item-index': index } as React.CSSProperties}
                >
                  <Snippet
                    id={snippet.id}
                    title={snippet.title}
                    description={snippet.description}
                    content={snippet.content}
                    language={snippet.language}
                    tags={snippet.tags}
                    userId={snippet.userId}
                    onDelete={(id) => removeSnippet(id)}
                    onEdit={setEditingId}
                    theme={theme}
                    isFavorite={isFavorite(snippet.id)}
                    onToggleFavorite={toggleFavorite}
                  />
                </div>
              ))}
            </div>
          )}
          {list.hasNextPage && (
            <LoadMore
              shown={favoriteSnippets.length}
              total={list.data?.pages.at(-1)?.total ?? favoriteSnippets.length}
              isLoading={list.isFetchingNextPage}
              hasFailed={list.isFetchNextPageError}
              onLoadMore={list.fetchNextPage}
            />
          )}
        </div>
      </div>

      <SnippetEditor snippetId={editingId} onSnippetIdChange={setEditingId} />

      <ErrorToast
        message={deleteError && 'Delete failed — snippet was restored'}
        onDismiss={resetDelete}
      />
    </div>
  );
};

export default Favorites;
