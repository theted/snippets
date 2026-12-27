import { useEffect, useRef } from 'react';
import { GlassButton } from 'glass-design-system';
import { formatNumber } from '../../utils/formatters';

/** How far ahead of the end the next page starts to load. */
const LOAD_AHEAD = '1200px';

type Props = {
  shown: number;
  total: number;
  isLoading: boolean;
  hasFailed: boolean;
  /** The same function on every render: a new one starts the watching over. */
  onLoadMore: () => unknown;
};

/** Loads the next page as the end of the list comes near. The button does the same by hand. */
const LoadMore = ({
  shown, total, isLoading, hasFailed, onLoadMore,
}: Props) => {
  const ref = useRef<HTMLDivElement>(null);

  // A new observer for every page: one that stays within reach would not report again.
  useEffect(() => {
    const element = ref.current;
    if (!element || isLoading || hasFailed) return undefined;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) onLoadMore();
    }, { rootMargin: LOAD_AHEAD });
    observer.observe(element);
    return () => observer.disconnect();
  }, [shown, isLoading, hasFailed, onLoadMore]);

  return (
    <div ref={ref} className="load-more">
      <p role={hasFailed ? 'alert' : undefined}>
        {hasFailed
          ? 'The next snippets did not load.'
          : `${formatNumber(shown)} of ${formatNumber(total)} shown`}
      </p>
      <GlassButton onClick={() => { onLoadMore(); }} disabled={isLoading}>
        {isLoading && 'Loading more…'}
        {!isLoading && (hasFailed ? 'Try again' : 'Show more')}
      </GlassButton>
    </div>
  );
};

export default LoadMore;
