import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Snippet as SnippetRecord } from '../../types';
import SnippetCard from './SnippetCard';
import {
  AUTO_GUTTER,
  getAutoColumnCount,
  getAutoColumnWidth,
  getSnippetColumnSpan,
  packVariableWidth,
} from './autoSizeUtils';
import { getSnippetRevealProps } from './snippetLayoutUtils';

const AutoSizeGrid = ({ snippets }: { snippets: SnippetRecord[] }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [containerWidth, setContainerWidth] = useState(0);
  const [itemHeights, setItemHeights] = useState<number[]>([]);

  // Before paint, so that a rearranged grid is never seen unplaced.
  useLayoutEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return undefined;
    }

    const updateWidth = () => setContainerWidth(container.offsetWidth);
    updateWidth();

    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const observer = new ResizeObserver(updateWidth);
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    // Filtering shortens the list: drop refs to cards that are gone.
    itemRefs.current.length = snippets.length;

    const updateHeights = () => {
      const nextHeights = itemRefs.current.map((element) => element?.offsetHeight ?? 0);
      setItemHeights((currentHeights) =>
        currentHeights.length === nextHeights.length &&
        currentHeights.every((height, index) => height === nextHeights[index])
          ? currentHeights
          : nextHeights,
      );
    };

    updateHeights();

    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const observer = new ResizeObserver(updateHeights);
    itemRefs.current.forEach((element) => {
      if (element) {
        observer.observe(element);
      }
    });

    return () => observer.disconnect();
  }, [snippets]);

  const colCount = getAutoColumnCount(containerWidth);
  const colWidth = getAutoColumnWidth(containerWidth, colCount);
  const spans = snippets.map((snippet) => getSnippetColumnSpan(snippet.content, colCount, colWidth));
  const isPositioned = itemHeights.length === snippets.length && itemHeights.every((height) => height > 0);
  const positions = isPositioned ? packVariableWidth(spans, itemHeights, colCount, colWidth) : null;
  const totalHeight = positions
    ? Math.max(...positions.map((position, index) => position.top + itemHeights[index]))
    : undefined;

  return (
    <div
      ref={containerRef}
      className="mt-12 md:mt-16"
      style={{
        position: 'relative',
        height: totalHeight,
        overflow: isPositioned ? 'visible' : 'hidden',
      }}
    >
      {snippets.map((snippet, index) => {
        const position = positions?.[index];
        const span = spans[index];
        const width = position?.width ?? span * colWidth + (span - 1) * AUTO_GUTTER;
        const revealProps = getSnippetRevealProps();

        return (
          <SnippetCard
            key={snippet.id}
            snippet={snippet}
            compact={span === 1}
            wrapperRef={(element) => {
              itemRefs.current[index] = element;
            }}
            className={revealProps.className}
            style={
              {
                ...revealProps.style,
                position: position ? 'absolute' : 'relative',
                left: position?.left ?? 0,
                top: position?.top ?? 0,
                width: `min(${width}px, 100%)`,
                opacity: position ? 1 : 0,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
};

export default AutoSizeGrid;
