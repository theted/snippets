import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export const createDrizzleDb = (pool: Pool) => {
  return drizzle(pool, { schema });
};

export type DrizzleDb = ReturnType<typeof createDrizzleDb>;
