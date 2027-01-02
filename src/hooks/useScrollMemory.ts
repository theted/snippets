import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import {
  getPosition, historyEntry, persistPositions, savePosition, scrollWhenReady, type ScrollState,
} from '../utils/scrollMemory';

/** Moving the page yourself beats any restoring that is still going on. */
const USER_SCROLL_EVENTS = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const;

const isReloadOrReturn = () => {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  return entry !== undefined && entry.type !== 'navigate';
};

/**
 * Back and Forward return to where that page was scrolled to, a new page starts at
 * the top, and a changed filter on the same page is left to the list.
 */
const useScrollMemory = () => {
  const location = useLocation();
  const { pathname } = location;
  const entry = historyEntry(location);
  const navigationType = useNavigationType();
  const lastPathname = useRef<string | null>(null);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    window.addEventListener('pagehide', persistPositions);
    return () => window.removeEventListener('pagehide', persistPositions);
  }, []);

  useLayoutEffect(() => {
    const isFirst = lastPathname.current === null;
    const isNewPage = lastPathname.current !== pathname;
    lastPathname.current = pathname;

    const { scrollFrom } = (location.state ?? {}) as ScrollState;
    // A new visit to a page that this tab had open before starts at the top.
    if (isFirst && !isReloadOrReturn()) savePosition(entry, 0);

    const known = getPosition(entry) ?? (scrollFrom === undefined ? undefined : getPosition(scrollFrom));
    const restores = navigationType === 'POP' || scrollFrom !== undefined;

    if (!restores) {
      if (isNewPage) window.scrollTo(0, 0);
      // Typing in the search makes a new entry without a scroll event to note its position.
      savePosition(entry, window.scrollY);
    }
    const giveUp = restores ? scrollWhenReady(known ?? 0) : undefined;

    const save = () => savePosition(entry, window.scrollY);
    window.addEventListener('scroll', save, { passive: true });
    if (giveUp) USER_SCROLL_EVENTS.forEach((name) => window.addEventListener(name, giveUp, { passive: true }));

    return () => {
      giveUp?.();
      window.removeEventListener('scroll', save);
      if (giveUp) USER_SCROLL_EVENTS.forEach((name) => window.removeEventListener(name, giveUp));
    };
    // Per history entry only: the rest is read as it is when the entry changes, and running again
    // for it would scroll the page under the reader.
  }, [entry]); // eslint-disable-line react-hooks/exhaustive-deps
};

export default useScrollMemory;
