// @vitest-environment node
/** Needs a throwaway database: see postgresAuthStore.test.ts. Every test has a scratch schema of its own. */
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from 'pg';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { applyMigrations } from './migrate';

const url = process.env.TEST_DATABASE_URL;
const real = join(process.cwd(), 'db/migrations');
const quiet = () => undefined;

describe.skipIf(!url)('applyMigrations', () => {
  let schema: string;
  let client: Client;
  let folder: string;
  let clients: Client[];

  const connect = async () => {
    const next = new Client({ connectionString: url, options: `-c search_path=${schema}` });
    await next.connect();
    clients.push(next);
    return next;
  };
  const write = (files: Record<string, string>) =>
    Object.entries(files).forEach(([name, text]) => writeFileSync(join(folder, name), text));
  const recorded = async () => (await client.query('SELECT name FROM schema_migrations ORDER BY name')).rows.map(({ name }) => name);
  const exists = async (table: string) => (await client.query('SELECT to_regclass($1) IS NOT NULL AS found', [table])).rows[0].found;

  beforeEach(async () => {
    schema = `migrate_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    clients = [];
    folder = mkdtempSync(join(tmpdir(), 'migrations-'));
    client = await connect();
    await client.query(`CREATE SCHEMA ${schema}`);
  });

  afterEach(async () => {
    await client.query(`DROP SCHEMA ${schema} CASCADE`);
    await Promise.all(clients.map((each) => each.end()));
    rmSync(folder, { recursive: true });
  });

  it('applies everything to an empty database, and nothing the next time', async () => {
    const files = readdirSync(real).sort();
    expect(await applyMigrations(client, real, quiet)).toEqual(files);
    expect(await recorded()).toEqual(files);
    expect(await applyMigrations(client, real, quiet)).toEqual([]);
  });

  it('changes no data in a database that was kept up to date by hand', async () => {
    for (const file of readdirSync(real).sort()) await client.query(readFileSync(join(real, file), 'utf8'));
    await client.query("INSERT INTO snippets (title, content, language) SELECT 't' || n, 'c', 'text' FROM generate_series(1, 20) n");
    await client.query("INSERT INTO snippet_tags (snippet_id, tag) VALUES (2, 'kept')");
    await client.query('DELETE FROM snippets WHERE id = 1');
    const data = async () => [
      (await client.query('SELECT * FROM snippets ORDER BY id')).rows,
      (await client.query('SELECT * FROM snippet_tags')).rows,
      (await client.query('SELECT last_value FROM snippets_id_seq')).rows,
    ];
    const before = await data();
    await applyMigrations(client, real, quiet);
    expect(await data()).toEqual(before);
  });

  it('keeps nothing of a file that fails, stops there, and goes on from it once it is repaired', async () => {
    write({ '1.sql': 'CREATE TABLE one ()', '2.sql': 'CREATE TABLE two (); SELECT nonsense', '3.sql': 'CREATE TABLE three ()' });
    await expect(applyMigrations(client, folder, quiet)).rejects.toThrow(/2\.sql failed.*nonsense/);
    expect(await recorded()).toEqual(['1.sql']);
    expect([await exists('two'), await exists('three')]).toEqual([false, false]);

    write({ '2.sql': 'CREATE TABLE two ()' });
    expect(await applyMigrations(client, folder, quiet)).toEqual(['2.sql', '3.sql']);
  });

  it('applies each file once when two deploys run at the same time', async () => {
    write({ '1.sql': 'CREATE TABLE counted (n INT); INSERT INTO counted VALUES (1); SELECT pg_sleep(0.2)' });
    const applied = await Promise.all([client, await connect()].map((each) => applyMigrations(each, folder, quiet)));
    expect(applied.flat()).toEqual(['1.sql']);
    expect((await client.query('SELECT * FROM counted')).rows).toEqual([{ n: 1 }]);
  });

  it('refuses a folder without migrations, which would otherwise pass for up to date', async () => {
    await expect(applyMigrations(client, folder, quiet)).rejects.toThrow('No migrations');
  });
});
