import type { SnippetLayout } from '../../config';
import type { Snippet as SnippetRecord } from '../../types';
import { CardContext, type CardActions } from './cardContext';
import SnippetCard from './SnippetCard';
import AutoSizeGrid from './AutoSizeGrid';
import MasonryGrid from './MasonryGrid';
import {
  CASCADE_PATTERN,
  CASCADE_ROW_CLASSES,
  LAYOUT_CLASSES,
  getSnippetRevealProps,
  groupByCascade,
} from './snippetLayoutUtils';

type LayoutProps = {
  snippets: SnippetRecord[];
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
            // A row is a position in the cascade, not a thing of its own.
            // eslint-disable-next-line react/no-array-index-key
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
