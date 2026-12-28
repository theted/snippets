/** `npm run api:migrate`: brings the database up to date. Every deploy runs it before the new version starts. */
import { join } from 'node:path';
import { getConfig } from './config';
import { createPostgresPool } from './database/postgresPool';
import { applyMigrations } from './database/migrate';

const migrate = async () => {
  // Only when it's asked for. A missing setting must not pass for "nothing to do".
  if (process.env.SNIPPETS_API_BACKEND === 'json-server') {
    console.log('The snippets are in a JSON file (SNIPPETS_API_BACKEND=json-server), so there is no database to update.');
    return;
  }

  const pool = createPostgresPool(getConfig().database);
  const client = await pool.connect();
  try {
    await applyMigrations(client, join(process.cwd(), 'db/migrations'));
  } finally {
    client.release();
    await pool.end();
  }
};

migrate().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
