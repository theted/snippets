import {
  memo,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { Masonry } from 'masonic';
import type { SnippetLayout } from '../../config';
import type { Snippet as SnippetRecord } from '../../types';
import { CardContext, type CardActions } from './cardContext';
import SnippetCard from './SnippetCard';
import {
  AUTO_GUTTER,
  AUTO_REFLOW_ANIMATIONS,
  CASCADE_PATTERN,
  CASCADE_ROW_CLASSES,
  LAYOUT_CLASSES,
  getAutoColumnCount,
  getAutoColumnWidth,
  getSnippetColumnSpan,
  getSnippetRevealProps,
  groupByCascade,
  packVariableWidth,
} from './snippetLayoutUtils';

type LayoutProps = {
  snippets: SnippetRecord[];
};

const MasonryCard = memo(({ data }: { data: SnippetRecord }) => <SnippetCard snippet={data} compact />);

const isContinued = (before: SnippetRecord[], after: SnippetRecord[]) =>
  before.length <= after.length && before.every(({ id }, index) => id === after[index].id);

/**
 * masonic can add to the end of its list, but not shrink or reorder it. The number
 * goes up when the list is another one, and stays when only a page was added.
 */
const useListVersion = (snippets: SnippetRecord[]) => {
  const [list, setList] = useState({ snippets, version: 0 });
  if (list.snippets === snippets) return list.version;

  const version = isContinued(list.snippets, snippets) ? list.version : list.version + 1;
  setList({ snippets, version });
  return version;
};

const MasonryGrid = ({ snippets }: LayoutProps) => {
  const version = useListVersion(snippets);

  return (
    <div className="mt-12 md:mt-16">
      <Masonry
        key={version}
        items={snippets}
        render={MasonryCard}
        columnGutter={32}
        columnWidth={380}
        overscanBy={2}
        itemKey={(snippet) => snippet.id}
      />
    </div>
  );
};

const StandardLayout = ({ snippets, layout }: LayoutProps & { layout: 'stream' | 'grid' }) => (
  <div className={LAYOUT_CLASSES[layout]}>
    {snippets.map((snippet, index) => (
      <SnippetCard
        key={snippet.id}
        snippet={snippet}
        compact={layout !== 'stream'}
        {...getSnippetRevealProps(layout === 'stream' ? index : undefined)}
      />
    ))}
  </div>
);

const CascadeGrid = ({ snippets }: LayoutProps) => {
  const rows = groupByCascade(snippets);
  let absoluteIndex = 0;

  return (
    <div className="mt-12 flex flex-col gap-8 md:mt-16 md:gap-10">
      {rows.map((row, rowIndex) => {
        const patternIndex = rowIndex % CASCADE_PATTERN.length;
        const rowStart = absoluteIndex;
        absoluteIndex += row.length;

        return (
          <div
            key={`${rowIndex}-${row.length}`}
            className={`grid gap-8 md:gap-10 ${CASCADE_ROW_CLASSES[patternIndex]}`}
          >
            {row.map((snippet, columnIndex) => (
              <SnippetCard
                key={snippet.id}
                snippet={snippet}
                compact={patternIndex > 0}
                {...getSnippetRevealProps(rowStart + columnIndex)}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
};

const SpotlightGrid = ({ snippets }: LayoutProps) => {
  const [hero, ...rest] = snippets;

  return (
    <div className="mt-12 md:mt-16">
      {hero && <SnippetCard snippet={hero} compact={false} {...getSnippetRevealProps(0)} />}

      {rest.length > 0 && (
        <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 md:gap-10 xl:grid-cols-3">
          {rest.map((snippet, index) => (
            <SnippetCard
              key={snippet.id}
              snippet={snippet}
              compact
              {...getSnippetRevealProps(index + 1)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const AutoSizeGrid = ({ snippets }: LayoutProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [containerWidth, setContainerWidth] = useState(0);
  const [itemHeights, setItemHeights] = useState<number[]>([]);

  useEffect(() => {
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

  useEffect(() => {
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
                transition: position
                  ? AUTO_REFLOW_ANIMATIONS
                    ? 'opacity 0.35s ease, top 0.45s cubic-bezier(0.4,0,0.2,1), left 0.45s cubic-bezier(0.4,0,0.2,1)'
                    : 'opacity 0.35s ease'
                  : 'none',
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
};

const renderLayout = (layout: SnippetLayout, snippets: SnippetRecord[]) => {
  switch (layout) {
    case 'auto':
      return <AutoSizeGrid snippets={snippets} />;
    case 'spotlight':
      return <SpotlightGrid snippets={snippets} />;
    case 'cascade':
      return <CascadeGrid snippets={snippets} />;
    case 'masonry':
      return <MasonryGrid snippets={snippets} />;
    case 'stream':
    case 'grid':
      return <StandardLayout snippets={snippets} layout={layout} />;
    default:
      return null;
  }
};

type Props = LayoutProps & {
  layout: SnippetLayout;
  actions: CardActions;
};

const SnippetLayouts = ({ snippets, layout, actions }: Props) => (
  <CardContext.Provider value={actions}>
    {renderLayout(layout, snippets)}
  </CardContext.Provider>
);

export default SnippetLayouts;
