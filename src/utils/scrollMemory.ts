/**
 * Where each history entry was scrolled to, and which list was last open. The browser
 * only restores a position when the page is already tall enough, and a list that loads
 * page by page often isn't. Kept in sessionStorage, so it survives a reload.
 */
const POSITIONS_KEY = 'scrollPositions';
const LAST_LIST_KEY = 'lastList';
const MAX_POSITIONS = 60;
/** How long to wait for the page to grow back to the position. */
const RESTORE_MS = 3_000;

const read = <T>(key: string, fallback: T): T => {
  try {
    return (JSON.parse(window.sessionStorage.getItem(key) ?? 'null') as T | null) ?? fallback;
  } catch {
    return fallback;
  }
};

const write = (key: string, value: unknown) => {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is full or blocked: positions then last until the page is reloaded.
  }
};

let positions: Map<string, number> | null = null;

const getPositions = () => {
  positions ??= new Map(read<[string, number][]>(POSITIONS_KEY, []));
  return positions;
};

export const savePosition = (entry: string, top: number) => {
  const known = getPositions();
  // Written last, so the oldest entries are the ones that go.
  known.delete(entry);
  known.set(entry, top);
};

export const getPosition = (entry: string): number | undefined => getPositions().get(entry);

export const persistPositions = () => write(POSITIONS_KEY, [...getPositions()].slice(-MAX_POSITIONS));

/** The first entry of every visit has the same key, 'default', so the path is part of it. */
export const historyEntry = ({ key, pathname }: { key: string; pathname: string }) => `${key}:${pathname}`;

type ListLocation = { path: string; entry: string };

export const rememberList = (list: ListLocation) => write(LAST_LIST_KEY, list);

/** Navigation state that asks for the position another history entry had. */
export type ScrollState = { scrollFrom?: string };

/** The way back to the list a snippet was opened from: its filters, and where it was scrolled to. */
export const getLastList = (): { path: string; state: ScrollState } => {
  const { path, entry } = read<ListLocation>(LAST_LIST_KEY, { path: '/', entry: '' });
  return { path, state: { scrollFrom: entry } };
};

/** Scrolls to `top` as soon as the page is tall enough. Returns a function that gives up. */
export const scrollWhenReady = (top: number): (() => void) => {
  const deadline = performance.now() + RESTORE_MS;
  let frame = 0;

  const attempt = () => {
    window.scrollTo({ top, behavior: 'instant' });
    if (Math.abs(window.scrollY - top) > 1 && performance.now() < deadline) {
      frame = requestAnimationFrame(attempt);
    }
  };
  attempt();

  return () => cancelAnimationFrame(frame);
};
