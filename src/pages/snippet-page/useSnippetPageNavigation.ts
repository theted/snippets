import { useCallback, useEffect, useRef, useState } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import type { SnippetId } from '../../types';
import { getLastList } from '../../utils/scrollMemory';
import { isNavigatingWithCard, navigateWithCard } from '../../utils/viewTransition';
import {
  consumeNavDirection,
  getEnterClassForDirection,
  isTypingElement,
  setHomeRestoreFlag,
  setSnippetNavDirection,
  type NavDirection,
} from './snippetPageUtils';

type TransitionStarter = (callback: () => void) => void;

type Params = {
  isEditing: boolean;
  prevId: SnippetId | null;
  nextId: SnippetId | null;
  navigate: NavigateFunction;
  startTransition: TransitionStarter;
};

const useSnippetPageNavigation = ({
  isEditing,
  prevId,
  nextId,
  navigate,
  startTransition,
}: Params) => {
  const [enterClass] = useState(() => {
    const direction = consumeNavDirection();
    // A card that is growing into this page is entrance enough.
    return isNavigatingWithCard() ? '' : getEnterClassForDirection(direction);
  });
  const [linkCopied, setLinkCopied] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const navigatingRef = useRef(false);
  const linkResetTimeoutRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (linkResetTimeoutRef.current !== null) {
        window.clearTimeout(linkResetTimeoutRef.current);
      }
    },
    [],
  );

  const navigateTo = useCallback(
    (targetId: SnippetId, direction: NavDirection) => {
      if (isEditing || navigatingRef.current) {
        return;
      }

      navigatingRef.current = true;
      setSnippetNavDirection(direction);

      startTransition(() => {
        navigate(`/snippets/${targetId}`);
      });
    },
    [isEditing, navigate, startTransition],
  );

  const navigateBack = useCallback(() => {
    if (isEditing || navigatingRef.current) {
      return;
    }

    navigatingRef.current = true;

    setHomeRestoreFlag();
    const { path, state } = getLastList();
    const id = contentRef.current?.dataset.snippetId;
    navigateWithCard(() => navigate(path, { state }), {
      from: contentRef.current?.querySelector('[data-snippet-card]'),
      to: () => document.querySelector<HTMLElement>(`[data-glide="${id}"] [data-snippet-card]`),
    });
  }, [isEditing, navigate]);

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // No clipboard over plain HTTP, or permission refused. The address bar still has the link.
      return;
    }
    setLinkCopied(true);

    if (linkResetTimeoutRef.current !== null) {
      window.clearTimeout(linkResetTimeoutRef.current);
    }

    linkResetTimeoutRef.current = window.setTimeout(() => {
      setLinkCopied(false);
    }, 2_000);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isTypingElement(document.activeElement)) {
        return;
      }

      if (event.key === 'c' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        contentRef.current?.querySelector<HTMLButtonElement>('[data-action="copy"]')?.click();
        return;
      }

      // Alt+arrow is the browser's back and forward.
      if (event.altKey || event.metaKey || event.ctrlKey || document.querySelector('dialog[open]')) {
        return;
      }

      if (event.key === 'Escape' && !isEditing) {
        navigateBack();
        return;
      }

      if (event.key === 'ArrowRight' && nextId !== null) {
        navigateTo(nextId, 'next');
      }

      if (event.key === 'ArrowLeft' && prevId !== null) {
        navigateTo(prevId, 'prev');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isEditing, navigateBack, navigateTo, nextId, prevId]);

  return {
    contentRef,
    enterClass,
    linkCopied,
    copyLink,
    navigateBack,
    navigateTo,
  };
};

export default useSnippetPageNavigation;
