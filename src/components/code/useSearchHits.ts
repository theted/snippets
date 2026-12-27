import { createContext, useContext, useEffect } from 'react';

const HIGHLIGHT_NAME = 'search-hit';
const NO_WORDS: string[] = [];

/** The words being searched for, for whatever shows results. */
export const SearchWordsContext = createContext<string[]>(NO_WORDS);

/**
 * One highlight for the whole page. It paints text by range, so the syntax colours and
 * React's elements stay as they are. Browsers without it still get the marked lines.
 */
const getHighlight = (): Highlight | null => {
  if (typeof Highlight === 'undefined' || !CSS.highlights) return null;

  const known = CSS.highlights.get(HIGHLIGHT_NAME);
  if (known) return known;

  const highlight = new Highlight();
  CSS.highlights.set(HIGHLIGHT_NAME, highlight);
  return highlight;
};

const toPattern = (words: string[]) => new RegExp(
  [...words]
    // The longest first, so "timeout" is marked whole when "time" is searched for as well.
    .sort((a, b) => b.length - a.length)
    .map((word) => word.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&'))
    .join('|'),
  'giu',
);

/** Where the pattern matches the text of an element, even across its child elements. */
export const findRanges = (element: Element, words: string[]): Range[] => {
  const matches = [...(element.textContent ?? '').matchAll(toPattern(words))];
  if (matches.length === 0) return [];

  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes: { node: Node; start: number; end: number }[] = [];
  for (let node = walker.nextNode(), start = 0; node; node = walker.nextNode()) {
    const end = start + (node.textContent ?? '').length;
    nodes.push({ node, start, end });
    start = end;
  }

  return matches.map((match) => {
    const from = match.index;
    const to = from + match[0].length;
    const first = nodes.find(({ end }) => end > from)!;
    const last = nodes.find(({ end }) => end >= to)!;
    const range = document.createRange();
    range.setStart(first.node, from - first.start);
    range.setEnd(last.node, to - last.start);
    return range;
  });
};

/** Scrolls a code block, and only that, to its first match when that is out of sight. */
const revealHit = (scroller: Element, range: Range) => {
  const view = scroller.getBoundingClientRect();
  const hit = range.getBoundingClientRect();
  const top = hit.top - view.top + scroller.scrollTop;
  const left = hit.left - view.left + scroller.scrollLeft;

  scroller.scrollTo({
    top: top + hit.height > view.height * 0.8 ? top - view.height / 3 : 0,
    left: left + hit.width > view.width ? left - view.width / 2 : 0,
    behavior: 'instant',
  });
};

/** Marks the searched words in some elements, such as the lines of a code block. */
const useSearchHits = (getElements: () => Iterable<Element> | undefined) => {
  const words = useContext(SearchWordsContext);

  // After every render, because that may have replaced the text.
  useEffect(() => {
    if (words.length === 0) return undefined;

    const highlight = getHighlight();
    const hits = [...(getElements() ?? [])]
      .map((element) => ({ element, ranges: findRanges(element, words) }))
      .filter(({ ranges }) => ranges.length > 0);

    hits.forEach(({ element, ranges }) => {
      element.setAttribute('data-hit', '');
      ranges.forEach((range) => highlight?.add(range));
    });

    return () => hits.forEach(({ element, ranges }) => {
      element.removeAttribute('data-hit');
      ranges.forEach((range) => highlight?.delete(range));
    });
  });

  // Only for another search, so the code stays where a reader scrolls it to.
  useEffect(() => {
    if (words.length === 0) return undefined;

    const elements = [...(getElements() ?? [])];
    const scroller = elements[0]?.closest('.code-scroll');
    const hit = elements.find((element) => findRanges(element, words).length > 0);
    if (!scroller || !hit) return undefined;

    revealHit(scroller, findRanges(hit, words)[0]);
    return () => scroller.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [words]); // eslint-disable-line react-hooks/exhaustive-deps
};

export default useSearchHits;
