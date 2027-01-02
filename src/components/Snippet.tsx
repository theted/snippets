import React, { useContext, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useGlassPointer } from 'glass-design-system';

import { useSnippetPermissions } from '../contexts/authContext';
import { Snippet as ISnippet, SnippetId } from '../types';
import { capitalize } from '../utils/helpers';
import { getLanguageLabel } from '../utils/language';
import { listUrl } from '../utils/listUrl';
import CodeBlock from './code/CodeBlock';
import useSearchHits from './code/useSearchHits';
import DeleteConfirmDialog from './DeleteConfirmDialog';
import Icon from './Icon';
import Chip from './Chip';
import SnippetTags from './SnippetTags';
import { play } from '../utils/motion';
import { navigateWithCard } from '../utils/viewTransition';

type Props = ISnippet & {
  onDelete: (id: SnippetId) => void;
  onEdit: (id: SnippetId) => void;
  theme: string;
  /** Smaller title and padding, capped height. Used by the grid-like layouts. */
  compact?: boolean;
  /** Show all the code, however tall (detail page). */
  forceAutoSize?: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: (id: SnippetId) => void;
  onFilterLanguage?: (language: string) => void;
  /** Where a tag leads. By default to every snippet with that tag. */
  tagUrl?: (tag: string) => string;
  /** Tags the list is filtered by. */
  activeTags?: string[];
};

const taggedUrl = (tag: string) => listUrl({ tags: [tag] });

/** How far outside the viewport a card starts highlighting. */
const HIGHLIGHT_MARGIN = '800px';

const Snippet: React.FC<Props> = ({
  id,
  title = '',
  content = '',
  description = '',
  language,
  tags = [],
  userId,
  onDelete,
  onEdit,
  theme,
  compact = false,
  forceAutoSize = false,
  isFavorite = false,
  onToggleFavorite,
  onFilterLanguage,
  tagUrl = taggedUrl,
  activeTags,
}) => {
  const navigate = useNavigate();
  const canManage = useSnippetPermissions().canManage(userId);
  // Null until Delete is first pressed, so that cards carry no dialog of their own before then.
  const [confirmingDelete, setConfirmingDelete] = useState<boolean | null>(null);
  // The detail page has one card, so it highlights at once; lists wait for the viewport.
  const [highlighted, setHighlighted] = useState(forceAutoSize);
  const cardRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  useGlassPointer(cardRef);
  useSearchHits(() => headerRef.current?.children);
  const languageLabel = getLanguageLabel(language);
  const Heading = forceAutoSize ? 'h1' : 'h2';

  useEffect(() => {
    const el = cardRef.current;
    if (highlighted || !el) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHighlighted(true);
          observer.disconnect();
        }
      },
      { rootMargin: HIGHLIGHT_MARGIN },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const open = () => navigateWithCard(() => navigate(`/snippets/${id}`), { from: cardRef.current });

  // A modified click is for a new tab or window, which the link handles itself.
  const handleTitleClick = (event: React.MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    open();
  };

  // Clicking the card opens it, but not while someone is reading or selecting the code.
  const handleCardClick = (event: React.MouseEvent<HTMLElement>) => {
    const target = event.target as Element;
    const inPortal = !event.currentTarget.contains(target);

    if (forceAutoSize || inPortal || target.closest('a, button, dialog, .code-frame')) return;
    if (window.getSelection()?.toString()) return;

    open();
  };

  const handleDeleteConfirm = async () => {
    setConfirmingDelete(false);
    await play(cardRef.current, [{ opacity: 0, transform: 'scale(0.96)' }], { duration: 180, easing: 'ease-in', fill: 'forwards' });
    onDelete(id);
  };

  const heading = capitalize(title || 'Untitled snippet');

  return (
    // The title link is the accessible way in; the card click is a pointer shortcut.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <article
      ref={cardRef}
      data-testid="snippet-card"
      data-snippet-card
      className={[
        'glass glass--glow snippet-card',
        compact ? 'snippet-card--compact' : 'glass--strong',
        forceAutoSize ? 'snippet-card--page' : '',
      ].join(' ')}
      style={{ maxHeight: forceAutoSize ? undefined : compact ? '500px' : '650px' }}
      onClick={handleCardClick}
    >
      <header ref={headerRef} className="snippet-card__header">
        <Heading className="snippet-card__title">
          {forceAutoSize ? heading : (
            <Link to={`/snippets/${id}`} onClick={handleTitleClick} data-snippet-link>{heading}</Link>
          )}
        </Heading>
        {description && <p className="snippet-card__description">{description}</p>}
        {tags.length > 0 && <SnippetTags tags={tags} tagUrl={tagUrl} activeTags={activeTags} />}
      </header>

      <CodeBlock
        content={content}
        language={language || 'javascript'}
        theme={theme}
        highlighted={highlighted}
        label={(
          <Chip
            onClick={onFilterLanguage ? () => onFilterLanguage(language ?? 'plaintext') : undefined}
            title={onFilterLanguage ? `Show all ${languageLabel} snippets` : undefined}
          >
            {languageLabel}
          </Chip>
        )}
      />

      {(onToggleFavorite || canManage) && (
        <div className="snippet-card__actions">
          {onToggleFavorite && (
            <button
              type="button"
              className="code-button"
              data-action="save"
              data-saved={isFavorite}
              onClick={(event) => {
                // The star answers a press, not a page that loads with it already lit.
                event.currentTarget.dataset.pressed = '';
                onToggleFavorite(id);
              }}
            >
              <Icon name={isFavorite ? 'star' : 'star-empty'} />
              {isFavorite ? 'Saved' : 'Save'}
            </button>
          )}
          {canManage && (
            <>
              <button type="button" className="code-button snippet-card__owner" onClick={() => onEdit(id)}>
                <Icon name="pencil" />
                Edit
              </button>
              <button type="button" className="code-button" onClick={() => setConfirmingDelete(true)}>
                <Icon name="trash" />
                Delete
              </button>
            </>
          )}
        </div>
      )}

      {confirmingDelete !== null && (
        <DeleteConfirmDialog
          open={confirmingDelete}
          onConfirm={() => { void handleDeleteConfirm(); }}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </article>
  );
};

export default Snippet;
