// @vitest-environment node
/** Needs a throwaway database: see postgresAuthStore.test.ts. Everything runs in a scratch schema. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const url = process.env.TEST_DATABASE_URL;
const directory = join(process.cwd(), 'db/migrations');

describe.skipIf(!url)('migrations on an empty database', () => {
  const client = new Client({ connectionString: url });
  const schema = `migrations_${Date.now()}`;

  const migrate = async () => {
    for (const file of readdirSync(directory).sort()) {
      await client.query(readFileSync(join(directory, file), 'utf8'));
    }
  };
  const insert = () => client.query(
    "INSERT INTO snippets (title, content, language) VALUES ('t', 'c', 'text') RETURNING id::int",
  );
  const ids = async () => (await client.query('SELECT id::int FROM snippets ORDER BY id')).rows.map((r) => r.id);

  beforeAll(async () => {
    await client.connect();
    await client.query(`CREATE SCHEMA ${schema}; SET search_path TO ${schema}`);
    await migrate();
  });

  afterAll(async () => {
    await client.query(`DROP SCHEMA ${schema} CASCADE`);
    await client.end();
  });

  it('can create a snippet straight away', async () => {
    await expect(insert()).resolves.toMatchObject({ rows: [{ id: 2 }] });
  });

  it('does not bring back a deleted seed, or reuse an id, when run again', async () => {
    await insert();
    await client.query('DELETE FROM snippets WHERE id IN (1, 3)');
    await migrate();
    expect(await ids()).toEqual([2]);
    await expect(insert()).resolves.toMatchObject({ rows: [{ id: 4 }] });
  });

  it('lets an API from before tags write as before, and drops the tags of a deleted snippet', async () => {
    const { rows: [{ id }] } = await insert();
    await client.query('INSERT INTO snippet_tags (snippet_id, tag) VALUES ($1, $2)', [id, 'sql']);
    await client.query("UPDATE snippets SET title = 'renamed' WHERE id = $1", [id]);
    const tags = async () => (await client.query('SELECT tag FROM snippet_tags WHERE snippet_id = $1', [id])).rows;
    expect(await tags()).toEqual([{ tag: 'sql' }]);
    await client.query('DELETE FROM snippets WHERE id = $1', [id]);
    expect(await tags()).toEqual([]);
  });
});

describe.skipIf(!url)('migration 007 on a database with snippets', () => {
  const client = new Client({ connectionString: url });
  const schema = `tags_${Date.now()}`;
  const files = readdirSync(directory).sort();
  const run = (file: string) => client.query(readFileSync(join(directory, file), 'utf8'));
  const rows = async () => (await client.query('SELECT * FROM snippets ORDER BY id')).rows;
  const columns = async () => (await client.query(
    'SELECT column_name, data_type, column_default FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 ORDER BY 1',
    [schema, 'snippets'],
  )).rows;

  beforeAll(async () => {
    await client.connect();
    await client.query(`CREATE SCHEMA ${schema}; SET search_path TO ${schema}`);
    for (const file of files.filter((name) => name < '007')) await run(file);
    await client.query("INSERT INTO snippets (title, content, language) SELECT 't' || n, 'c', 'text' FROM generate_series(1, 50) n");
  });

  afterAll(async () => {
    await client.query(`DROP SCHEMA ${schema} CASCADE`);
    await client.end();
  });

  it('changes no row and no column that was there, however often it runs', async () => {
    const before = [await rows(), await columns()];
    await run('007_create_snippet_tags.sql');
    await client.query("INSERT INTO snippet_tags (snippet_id, tag) VALUES (1, 'kept')");
    for (const file of files) await run(file);
    expect([await rows(), await columns()]).toEqual(before);
    expect((await client.query('SELECT * FROM snippet_tags')).rows).toEqual([{ snippet_id: '1', tag: 'kept' }]);
  });
});
