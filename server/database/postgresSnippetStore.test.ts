// @vitest-environment node
/** Needs a throwaway database: see postgresAuthStore.test.ts. Everything runs in a scratch schema. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { CreateSnippet } from '../../src/types';
import { countFacets, filterSnippets, type SnippetFilter } from '../../src/utils/searchSnippets';
import { createDrizzleDb } from './db';
import './postgresPool';
import { createPostgresSnippetStore } from './postgresSnippetStore';
import { TagsUnavailableError } from './snippetStore';

const url = process.env.TEST_DATABASE_URL;
const directory = join(process.cwd(), 'db/migrations');
const TAGS_MIGRATION = '007_create_snippet_tags.sql';

const samples: CreateSnippet[] = [
  { title: 'Debounce', content: 'setTimeout(run, wait)', language: 'typescript', tags: ['timing', 'events'] },
  { title: 'Settled value', content: 'useEffect(() => {})', language: 'typescript', tags: ['react', 'timing'] },
  { title: 'Retry', content: 'sleep 1', description: 'With 100% jitter', language: 'bash', tags: ['http'] },
  { title: 'LINQ', content: 'items.Where(x => x)', language: 'csharp', tags: [] },
  { title: 'snake_case', content: 'def to_snake(): ...', language: 'python', tags: ['c++'] },
  { title: 'snakeXcase', content: '100 percent', language: 'python', tags: ['timing'] },
];

describe.skipIf(!url)('snippets and tags in Postgres', () => {
  const schema = `store_${Date.now()}`;
  const pool = new Pool({ connectionString: url, options: `-c search_path=${schema}` });
  const store = createPostgresSnippetStore(createDrizzleDb(pool));
  const migrate = (file: string) => pool.query(readFileSync(join(directory, file), 'utf8'));
  const titles = async (filter: Parameters<typeof store.listSnippets>[0]) =>
    (await store.listSnippets(filter)).map(({ title }) => title);

  beforeAll(async () => {
    await pool.query(`CREATE SCHEMA ${schema}`);
    for (const file of readdirSync(directory).sort()) {
      if (file < TAGS_MIGRATION) await migrate(file);
    }
    await pool.query('DELETE FROM snippets');
  });

  afterAll(async () => {
    await pool.query(`DROP SCHEMA ${schema} CASCADE`);
    await pool.end();
  });

  // The order matters: this describe walks one database through the deploy.
  describe('before migration 007', () => {
    it('lists, counts, creates and updates without tags', async () => {
      const { id } = await store.createSnippet({ ...samples[0], tags: [] }, null);
      await store.updateSnippet(id, { ...samples[0], title: 'Renamed', tags: undefined });
      expect(await store.listSnippets({ query: 'renamed' })).toEqual([
        { id, title: 'Renamed', content: samples[0].content, description: '', language: 'typescript' },
      ]);
      expect(await store.getFacets({})).toEqual({
        total: 1, languages: [{ language: 'typescript', count: 1 }], tags: [],
      });
      expect(await store.listSnippets({ tags: ['timing'] })).toEqual([]);
      expect(await store.deleteSnippet(id)).toBe(true);
    });

    it('refuses a snippet with tags instead of dropping them', async () => {
      await expect(store.createSnippet(samples[0], null)).rejects.toThrow(TagsUnavailableError);
      expect(await store.countSnippets({})).toBe(0);
    });
  });

  describe('after it', () => {
    beforeAll(async () => {
      await migrate(TAGS_MIGRATION);
      for (const sample of samples) await store.createSnippet(sample, null);
    });

    it('picks the table up without a restart', async () => {
      expect(await store.listSnippets({ query: 'debounce' })).toMatchObject([{ tags: ['events', 'timing'] }]);
    });

    it('replaces the tags on update, and keeps them when none are given', async () => {
      const { id } = await store.createSnippet({ ...samples[0], title: 'Edited', tags: ['a', 'b'] }, null);
      expect(await store.updateSnippet(id, { ...samples[0], tags: ['b', 'c'] })).toMatchObject({ tags: ['b', 'c'] });
      expect(await store.updateSnippet(id, { ...samples[0], tags: undefined })).toMatchObject({ tags: ['b', 'c'] });
      expect(await store.updateSnippet(id, { ...samples[0], tags: [] })).toMatchObject({ tags: [] });
      await store.deleteSnippet(id);
      expect(await store.updateSnippet(id, samples[0])).toBeNull();
    });

    it('takes % and _ in a search literally', async () => {
      expect(await titles({ query: '100%' })).toEqual(['Retry']);
      expect(await titles({ query: 'snake_case' })).toEqual(['snake_case']);
      expect(await titles({ query: '\\' })).toEqual([]);
    });

    it.each<SnippetFilter>([
      {}, { q: 'timing' }, { q: '#timing react' }, { q: 'c#' }, { q: 'jitter retry' }, { q: 'shell' },
      { language: 'typescript' }, { tags: ['timing'] }, { tags: ['timing', 'react'] },
      { tags: ['timing'], language: 'python' }, { tags: ['timing'], language: 'typescript', q: 'debounce' },
      { tags: ['none'] }, { tags: ['c++'] },
    ])('finds and counts the same as the client for %j', async (filter) => {
      const all = await store.listSnippets({});
      const { q: query, language, tags } = filter;

      expect(await store.listSnippets({ query, language, tags })).toEqual(filterSnippets(all, filter));
      expect(await store.countSnippets({ query, language, tags })).toBe(filterSnippets(all, filter).length);
      expect(await store.getFacets({ language, tags })).toEqual(countFacets(all, { language, tags }));
    });

    it('pages by cursor in both directions, and by id', async () => {
      const ids = (await store.listSnippets({})).map(({ id }) => id);
      const page = async (options: Parameters<typeof store.listSnippets>[0]) =>
        (await store.listSnippets(options)).map(({ id }) => id);

      expect(await page({ limit: 2, cursor: ids[1] })).toEqual(ids.slice(2, 4));
      expect(await page({ limit: 2, cursor: ids[3], order: 'asc' })).toEqual([ids[2], ids[1]]);
      expect(await page({ ids: [ids[4], ids[0]] })).toEqual([ids[0], ids[4]]);
    });
  });
});
