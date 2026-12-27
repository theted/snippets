import {
  forwardRef, useImperativeHandle, useRef, type KeyboardEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { getLanguageLabel } from '../utils/language';
import Icon from './Icon';

type Props = {
  query: string;
  onQueryChange: (query: string) => void;
  languages: { language: string; count: number }[];
  activeLanguage: string | null;
  total: number;
  /** ArrowDown or Enter from the field: move on to the results. */
  onEnterResults: () => void;
};

export type FinderHandle = { focus: () => void };

const Finder = forwardRef<FinderHandle, Props>(({
  query, onQueryChange, languages, activeLanguage, total, onEnterResults,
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
    }
  };

  // A language link keeps the search, so the two filters combine.
  const search = query ? `?q=${encodeURIComponent(query)}` : '';

  return (
    <div className="finder glass glass--strong" role="search">
      <div className="finder__field">
        <Icon name="search" />
        <input
          ref={inputRef}
          type="search"
          name="q"
          className="finder__input"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search snippets and code"
          aria-label="Search snippets"
          autoComplete="off"
          spellCheck={false}
        />
        <kbd className="finder__hint" aria-hidden="true">/</kbd>
      </div>

      {languages.length > 0 && (
        <nav className="finder__languages" aria-label="Languages">
          <Link
            to={{ pathname: '/', search }}
            className="language-filter"
            aria-current={activeLanguage === null ? 'page' : undefined}
          >
            All
            <span className="language-filter__count">{total}</span>
          </Link>
          {languages.map(({ language, count }) => (
            <Link
              key={language}
              to={{ pathname: `/language/${encodeURIComponent(language)}`, search }}
              className="language-filter"
              aria-current={activeLanguage === language ? 'page' : undefined}
            >
              {getLanguageLabel(language)}
              <span className="language-filter__count">{count}</span>
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
});

export default Finder;
