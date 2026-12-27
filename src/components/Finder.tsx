import {
  forwardRef, useImperativeHandle, useRef, type KeyboardEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { getLanguageLabel } from '../utils/language';
import Icon from './Icon';
import TagName from './TagName';

/** The API takes no longer search. */
const MAX_QUERY_LENGTH = 200;

type Props = {
  query: string;
  onQueryChange: (query: string) => void;
  /** Tags the list is filtered by. */
  tags: string[];
  /** The address without this tag. */
  tagUrl: (tag: string) => string;
  onRemoveTag: (tag: string) => void;
  languages: { language: string; count: number }[];
  activeLanguage: string | null;
  languageUrl: (language: string | null) => string;
  total: number;
  /** ArrowDown or Enter from the field: move on to the results. */
  onEnterResults: () => void;
};

export type FinderHandle = { focus: () => void };

const Finder = forwardRef<FinderHandle, Props>(({
  query, onQueryChange, tags, tagUrl, onRemoveTag, languages, activeLanguage, languageUrl, total, onEnterResults,
}, ref) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    focus: () => {
      inputRef.current?.focus();
      inputRef.current?.select();
    },
  }));

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'Enter') {
      event.preventDefault();
      onEnterResults();
    } else if (event.key === 'Escape') {
      if (query) onQueryChange('');
      else inputRef.current?.blur();
    } else if (event.key === 'Backspace' && !query && tags.length > 0) {
      onRemoveTag(tags[tags.length - 1]);
    }
  };

  return (
    <div className="finder glass glass--strong" role="search">
      <div className="finder__field">
        <Icon name="search" />
        {tags.map((tag) => (
          <Link key={tag} to={tagUrl(tag)} className="tag" aria-current aria-label={`Stop filtering by ${tag}`}>
            <TagName tag={tag} />
            <span aria-hidden="true">×</span>
          </Link>
        ))}
        <input
          ref={inputRef}
          type="search"
          name="q"
          className="finder__input"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={tags.length > 0 ? 'Search in these' : 'Search snippets and code'}
          aria-label="Search snippets"
          maxLength={MAX_QUERY_LENGTH}
          autoComplete="off"
          spellCheck={false}
        />
        <kbd className="finder__hint" aria-hidden="true">/</kbd>
      </div>

      {languages.length > 0 && (
        <nav className="finder__languages" aria-label="Languages">
          <Link
            to={languageUrl(null)}
            className="language-filter"
            aria-current={activeLanguage === null ? 'page' : undefined}
          >
            All
            {' '}
            <span className="language-filter__count">{total}</span>
          </Link>
          {languages.map(({ language, count }) => (
            <Link
              key={language}
              to={languageUrl(language)}
              className="language-filter"
              aria-current={activeLanguage === language ? 'page' : undefined}
            >
              {getLanguageLabel(language)}
              {' '}
              <span className="language-filter__count">{count}</span>
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
});

export default Finder;
