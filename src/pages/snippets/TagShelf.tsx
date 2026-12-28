import { useState } from 'react';
import { Link } from 'react-router-dom';
import TagName from '../../components/TagName';
import type { SnippetFacets } from '../../types';

/** One row on a desktop. The most used come first. */
const COLLAPSED_COUNT = 12;

type Props = {
  tags: SnippetFacets['tags'];
  tagUrl: (tag: string) => string;
};

/** Tags that would narrow the list further, each with the number of snippets it would leave. */
const TagShelf = ({ tags, tagUrl }: Props) => {
  const [isExpanded, setIsExpanded] = useState(false);
  if (tags.length === 0) return null;

  const isLong = tags.length > COLLAPSED_COUNT;

  return (
    <nav className="tag-shelf" data-expanded={isExpanded} aria-label="Tags">
      {(isExpanded ? tags : tags.slice(0, COLLAPSED_COUNT)).map(({ tag, count }) => (
        <Link key={tag} to={tagUrl(tag)} className="tag">
          <TagName tag={tag} />
          {' '}
          <span className="tag__count">{count}</span>
        </Link>
      ))}
      {isLong && (
        <button
          type="button"
          className="tag-shelf__more"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? 'Fewer tags' : `All ${tags.length} tags`}
        </button>
      )}
    </nav>
  );
};

export default TagShelf;
