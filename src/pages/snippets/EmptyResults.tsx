import { GlassButton } from 'glass-design-system';
import { SpinFigure } from '../../components/Spinner';
import { describeFilter, getSnippetEmptyStateMessage } from './snippetLayoutUtils';

type Props = {
  isPending: boolean;
  hasFailed: boolean;
  language: string | null;
  tags: string[];
  query: string;
  onRetry: () => void;
  onClearSearch: () => void;
  onClearAll: () => void;
};

/** What stands where the cards would be: still loading, failed to, or nothing to show. */
const EmptyResults = ({
  isPending, hasFailed, language, tags, query, onRetry, onClearSearch, onClearAll,
}: Props) => {
  if (isPending) {
    return (
      <div className="results-empty">
        <SpinFigure />
      </div>
    );
  }

  if (hasFailed) {
    return (
      <div className="results-empty">
        <p>The archive did not load.</p>
        <GlassButton size="sm" onClick={onRetry}>Try again</GlassButton>
      </div>
    );
  }

  if (!query.trim() && tags.length === 0) {
    return <p className="results-empty">{getSnippetEmptyStateMessage(language)}</p>;
  }

  return (
    <div className="results-empty">
      <p>{describeFilter({ language, tags, query: query.trim() })}</p>
      <div className="results-empty__actions">
        {query && <GlassButton size="sm" onClick={onClearSearch}>Clear search</GlassButton>}
        {tags.length > 0 && <GlassButton size="sm" onClick={onClearAll}>Clear all filters</GlassButton>}
      </div>
    </div>
  );
};

export default EmptyResults;
