import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useNavigationType, useSearchParams } from 'react-router-dom';
import { listUrl, tagsFromSearch } from '../../utils/listUrl';
import { historyEntry, rememberList } from '../../utils/scrollMemory';

/** The tags with this one added, or taken out. */
export const toggleTag = (tags: string[], tag: string) => (
  tags.includes(tag) ? tags.filter((other) => other !== tag) : [...tags, tag]
);

/**
 * What the list is narrowed to: a language, any number of tags and a search. All of it
 * is in the address. A choice adds a history entry, typing replaces the current one.
 */
const useSnippetFilter = (language: string | null) => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();

  // The field owns the text: the router applies URL changes in a transition, which
  // drops keystrokes from a controlled input. The URL only keeps a copy.
  const [query, setQueryText] = useState(() => searchParams.get('q') ?? '');
  const tagKey = tagsFromSearch(searchParams).join();
  const tags = useMemo(() => tagKey.split(',').filter(Boolean), [tagKey]);

  // Typing replaces the history entry; anything else (Back, a link) brings its own search.
  useEffect(() => {
    if (navigationType !== 'REPLACE') setQueryText(searchParams.get('q') ?? '');
  }, [location.key, navigationType, searchParams]);

  useEffect(() => {
    rememberList({ path: `${location.pathname}${location.search}`, entry: historyEntry(location) });
  }, [location]);

  const setQuery = (q: string) => {
    setQueryText(q);
    navigate(listUrl({ language, q, tags }), { replace: true });
  };

  /** The address with this tag added to the filter, or taken out of it. */
  const tagUrl = useCallback((tag: string) => listUrl({
    language, q: query, tags: toggleTag(tags, tag),
  }), [language, query, tags]);

  const languageUrl = useCallback(
    (other: string | null) => listUrl({ language: other, q: query, tags }),
    [query, tags],
  );

  return {
    query, setQuery, tags, tagUrl, languageUrl,
  };
};

export default useSnippetFilter;
