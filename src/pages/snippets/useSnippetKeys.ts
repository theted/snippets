import { useEffect } from 'react';
import { isTypingElement } from '../snippet-page/snippetPageUtils';

const cardLinks = () => Array.from(document.querySelectorAll<HTMLElement>('[data-snippet-link]'));

export const focusSnippet = (index: number) => {
  const link = cardLinks()[index];
  link?.focus({ preventScroll: true });
  link?.closest('[data-snippet-card]')?.scrollIntoView({ block: 'nearest' });
};

/**
 * List keys: "/" search, j / k (or arrows) to move between snippets,
 * c to copy and f to save the one that has focus.
 */
const useSnippetKeys = (focusSearch: () => void) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // The search field handles its own arrows before the event gets here.
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingElement(document.activeElement) || document.body.classList.contains('dialog-open')) return;

      const card = document.activeElement?.closest('[data-snippet-card]') ?? null;
      const current = cardLinks().findIndex((link) => card?.contains(link));
      const press = (action: string) => card?.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)?.click();

      if (event.key === '/') {
        focusSearch();
      } else if (event.key === 'j' || (event.key === 'ArrowDown' && card)) {
        focusSnippet(current + 1);
      } else if (event.key === 'k' || (event.key === 'ArrowUp' && card)) {
        if (current > 0) focusSnippet(current - 1);
        else focusSearch();
      } else if (event.key === 'c' && card) {
        press('copy');
      } else if (event.key === 'f' && card) {
        press('save');
      } else {
        return;
      }

      event.preventDefault();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [focusSearch]);
};

export default useSnippetKeys;
