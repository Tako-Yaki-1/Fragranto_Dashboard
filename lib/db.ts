import { Pool, type QueryResultRow } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var fragrantoPool: Pool | undefined;
}

const pool =
  globalThis.fragrantoPool ??
  new Pool({ connectionString: process.env.DATABASE_URL });

if (process.env.NODE_ENV !== "production") globalThis.fragrantoPool = pool;

// Idle connections dropped by the server (Neon pause, restart) must not crash the process.
pool.on("error", (error) => console.error("Database pool error:", error));

export function query<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  return pool.query<T>(text, params);
}

export { pool };
