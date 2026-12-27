import { SnippetFacetsSchema, type Snippet, type SnippetFacets, type SnippetId } from '../types';
import { get, getList } from './api';
import { countFacets, filterSnippets, type SnippetFilter } from './searchSnippets';

/** Fills whole rows in the two, three and four column layouts, and in the cascade. */
export const PAGE_SIZE = 24;

/** What one request may ask for by id. */
const MAX_IDS = 500;

export type SnippetPage = {
  snippets: Snippet[];
  /** How many match in all, on every page together. */
  total: number;
  nextCursor: SnippetId | null;
};

type PageOptions = {
  /** Start after this snippet. */
  cursor?: SnippetId | null;
  limit?: number;
  order?: 'asc' | 'desc';
};

const buildQuery = ({ q, language, tags = [], ids = [] }: SnippetFilter, options: PageOptions = {}) => {
  const params = new URLSearchParams();

  if (q) params.set('q', q);
  if (language) params.set('language', language);
  tags.forEach((tag) => params.append('tag', tag));
  ids.slice(0, MAX_IDS).forEach((id) => params.append('id', String(id)));
  if (options.order) {
    params.set('_sort', 'id');
    params.set('_order', options.order);
  }
  if (options.limit) params.set('limit', String(options.limit));
  if (options.cursor) params.set('cursor', String(options.cursor));

  return params.toString();
};

/** The page an API with paging would have sent, cut from the whole archive. */
const cutPage = (
  archive: Snippet[],
  filter: SnippetFilter,
  { cursor, limit = PAGE_SIZE, order }: PageOptions,
): SnippetPage => {
  const matches = filterSnippets(archive, filter);
  const rest = cursor
    ? matches.filter(({ id }) => (order === 'asc' ? id > cursor : id < cursor))
    : matches;

  return {
    snippets: rest.slice(0, limit),
    total: matches.length,
    nextCursor: rest.length > limit ? rest[limit - 1].id : null,
  };
};

/**
 * One page, newest first unless `order` says otherwise. The json-server mock, and an
 * API from before paging, answer with the whole archive: then the page is cut here.
 */
export const fetchSnippetPage = async (
  filter: SnippetFilter,
  options: PageOptions = {},
): Promise<SnippetPage> => {
  const asked = { limit: PAGE_SIZE, order: 'desc' as const, ...options };
  const { items, total, nextCursor } = await getList<Snippet>(`snippets?${buildQuery(filter, asked)}`);

  return total === null ? cutPage(items, filter, asked) : { snippets: items, total, nextCursor };
};

/** Counts from the API, or from the whole archive when it has no such route. */
export const fetchFacets = async (
  filter: Pick<SnippetFilter, 'language' | 'tags'>,
): Promise<SnippetFacets> => {
  const query = buildQuery(filter);

  try {
    return SnippetFacetsSchema.parse(await get<unknown>(`snippets/facets${query && `?${query}`}`));
  } catch {
    return countFacets(await get<Snippet[]>('snippets'), filter);
  }
};
