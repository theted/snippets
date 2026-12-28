import { normalizeTags } from './tags';

type ListFilter = { language?: string | null; q?: string; tags?: string[] };

/** The address of a list. It holds the whole filter, so it can be shared and bookmarked. */
export const listUrl = ({ language, q, tags = [] }: ListFilter): string => {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  tags.forEach((tag) => params.append('tag', tag));

  const search = params.toString();
  return `${language ? `/language/${encodeURIComponent(language)}` : '/'}${search && `?${search}`}`;
};

export const tagsFromSearch = (params: URLSearchParams): string[] => normalizeTags(params.getAll('tag'));
