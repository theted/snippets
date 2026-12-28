import { Link } from 'react-router-dom';
import TagName from './TagName';

type Props = {
  tags: string[];
  /** Where a tag leads. */
  tagUrl: (tag: string) => string;
  /** Tags the list is filtered by. */
  activeTags?: string[];
};

/** The tags of one snippet, as links to the list with that tag. */
const SnippetTags = ({ tags, tagUrl, activeTags = [] }: Props) => (
  <ul className="snippet-tags" aria-label="Tags">
    {tags.map((tag) => {
      const isActive = activeTags.includes(tag);

      return (
        <li key={tag}>
          <Link
            to={tagUrl(tag)}
            className="tag"
            aria-current={isActive || undefined}
            title={isActive ? `Stop filtering by ${tag}` : `Show snippets tagged ${tag}`}
          >
            <TagName tag={tag} />
          </Link>
        </li>
      );
    })}
  </ul>
);

export default SnippetTags;
