import { forwardRef } from 'react';
import type { SnippetLayout } from '../../config';
import { formatCountLabel, formatNumber } from '../../utils/formatters';
import SnippetLayoutToggle from './SnippetLayoutToggle';

type Props = {
  /** How many match the filter. Null without a filter, or while the API is still looking. */
  found: number | null;
  /** How many there are without it. */
  total: number | null;
  isSearching: boolean;
  layout: SnippetLayout;
  /** Left out where the layout is fixed. */
  onLayoutChange?: (layout: SnippetLayout) => void;
};

const ResultsBar = forwardRef<HTMLParagraphElement, Props>(({
  found, total, isSearching, layout, onLayoutChange,
}, ref) => {
  const all = total === null ? '' : formatCountLabel(total, 'snippet');

  return (
    <div className="results-bar">
      <p ref={ref} className="results-bar__count" role="status" tabIndex={-1}>
        {isSearching && 'Searching…'}
        {!isSearching && (found === null ? all : `${formatNumber(found)} of ${all}`)}
      </p>
      <p className="results-bar__keys">
        <kbd>j</kbd> <kbd>k</kbd> move <kbd>c</kbd> copy <kbd>Enter</kbd> open
      </p>
      {onLayoutChange && <SnippetLayoutToggle layout={layout} onChange={onLayoutChange} />}
    </div>
  );
});

export default ResultsBar;
