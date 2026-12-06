// Node-side database helper used by the 'db:query' task (see cypress.config.ts).
// The connection pool is created on first use, so runs without database specs never connect.
import pg from 'pg';

export interface QueryArgs {
  sql: string;
  params?: unknown[];
}

// Local test database from docker-compose.yml; CI and Docker set DB_URL explicitly.
const DB_URL = process.env.DB_URL ?? 'postgres://qa:qa_local_only@localhost:5432/orders';

let pool: pg.Pool | null = null;

export async function queryDb({ sql, params = [] }: QueryArgs): Promise<Record<string, unknown>[]> {
  // allowExitOnIdle: idle connections do not keep the Cypress process alive at the end of the run
  pool ??= new pg.Pool({ connectionString: DB_URL, allowExitOnIdle: true });
  const result = await pool.query(sql, params);
  return result.rows; // a task must return a value (or null), never undefined
}

export async function closeDb(): Promise<null> {
  await pool?.end();
  pool = null;
  return null;
}
