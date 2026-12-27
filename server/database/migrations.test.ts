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
});
