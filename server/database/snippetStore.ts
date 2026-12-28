import { CreateSnippet, Snippet, SnippetFacets, SnippetId, UserId } from '../../src/types';

export type SnippetFilter = {
  /** Every word has to match somewhere. */
  query?: string;
  language?: string;
  /** A snippet has to carry all of them. */
  tags?: string[];
  ids?: SnippetId[];
};

export type ListSnippetsOptions = SnippetFilter & {
  sortBy?: 'id';
  order?: 'asc' | 'desc';
  /** Start after this id, in the given order. */
  cursor?: SnippetId;
  limit?: number;
};

export type SnippetStats = {
  totalSnippets: number;
  totalLanguages: number;
  totalLines: number;
  totalBytes: number;
  topLanguages: { language: string; count: number; totalBytes: number }[];
};

/** The database has no tags table yet, so tags cannot be stored. */
export class TagsUnavailableError extends Error {
  constructor() {
    super('This server cannot store tags yet. Remove the tags to save the snippet.');
    this.name = 'TagsUnavailableError';
  }
}

export interface SnippetStore {
  listSnippets(options: ListSnippetsOptions): Promise<Snippet[]>;
  countSnippets(filter: SnippetFilter): Promise<number>;
  /** Languages within the given tags, and tags within the language and tags. */
  getFacets(filter: Pick<SnippetFilter, 'language' | 'tags'>): Promise<SnippetFacets>;
  getSnippet(id: SnippetId): Promise<Snippet | null>;
  /** `ownerId` is null when auth is disabled. */
  createSnippet(input: CreateSnippet, ownerId: UserId | null): Promise<Snippet>;
  /** Without `tags` in the input the snippet keeps the ones it has. */
  updateSnippet(id: SnippetId, input: CreateSnippet): Promise<Snippet | null>;
  deleteSnippet(id: SnippetId): Promise<boolean>;
  getStats(): Promise<SnippetStats>;
  close(): Promise<void>;
}
