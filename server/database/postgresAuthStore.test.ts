// @vitest-environment node
/**
 * Runs only against a throwaway database:
 *   TEST_DATABASE_URL=postgres://…  npx vitest run server/database
 * The database must have db/migrations applied. Never point it at real data.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { createDrizzleDb } from './db';
import { AccountConflictError } from './authStore';
import { createPostgresAuthStore } from './postgresAuthStore';
import { createPostgresPool } from './postgresPool';

const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)('Google sign-in against Postgres', () => {
  const pool = createPostgresPool({
    provider: 'postgres', connectionString: url, host: '', port: 0, database: '', user: '', password: '', ssl: false,
  });
  const store = createPostgresAuthStore(createDrizzleDb(pool));
  const run = Date.now();
  const identity = (subject: string, email: string) => ({
    subject: `${subject}-${run}`, email: `${email}-${run}@example.com`, displayName: subject,
  });

  afterAll(() => pool.end());

  it('returns the same user on every sign-in, even after their address changes', async () => {
    const first = await store.upsertGoogleUser(identity('sub-a', 'a'));
    const again = await store.upsertGoogleUser(identity('sub-a', 'a-renamed'));
    expect(again.id).toBe(first.id);
  });

  it('keeps one Google account per user', async () => {
    await store.upsertGoogleUser(identity('sub-b', 'b'));
    await expect(store.upsertGoogleUser(identity('sub-c', 'b'))).rejects.toThrow(AccountConflictError);
  });
});
