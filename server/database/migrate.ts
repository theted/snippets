import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ClientBase } from 'pg';

/**
 * Applies the files in `directory` that this database hasn't had, in order of their names. Each one
 * goes in as a whole or not at all, and the first that fails stops the rest.
 *
 * A database from before schema_migrations gets every file once more. They were written to be run
 * again and again, which is how they were applied until then.
 */
export const applyMigrations = async (client: ClientBase, directory: string, log = console.log) => {
  const files = (await readdir(directory)).filter((name) => name.endsWith('.sql')).sort();
  if (files.length === 0) throw new Error(`No migrations in ${directory}.`);

  // Two at once would both see the same file as new: the second waits here.
  await client.query("SELECT pg_advisory_lock(hashtext('snippets migrations'))");
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    const { rows } = await client.query<{ name: string }>('SELECT name FROM schema_migrations');
    const applied = new Set(rows.map(({ name }) => name));
    const pending = files.filter((name) => !applied.has(name));

    for (const name of pending) {
      const statements = await readFile(join(directory, name), 'utf8');
      await client.query('BEGIN');
      try {
        // The site is still answering. Rather give up than queue its requests behind a lock.
        await client.query("SET LOCAL lock_timeout = '10s'");
        await client.query(statements);
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`${name} failed, and nothing of it was kept: ${(error as Error).message}`, { cause: error });
      }
      log(`Applied ${name}`);
    }

    log(pending.length === 0 ? 'The database is up to date.' : `The database is up to date, ${pending.length} new.`);
    return pending;
  } finally {
    await client.query("SELECT pg_advisory_unlock(hashtext('snippets migrations'))");
  }
};
