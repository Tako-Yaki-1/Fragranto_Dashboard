import assert from "node:assert/strict";

/** Points DATABASE_URL at the test database. Must run before lib/db is imported. */
export function useTestDb(): void {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // CI supplies real env vars.
  }
  const url = process.env.TEST_DATABASE_URL;
  assert.ok(url && url.includes("fragranto_test"), "TEST_DATABASE_URL must point at fragranto_test");
  process.env.DATABASE_URL = url;
}

export async function resetDb(): Promise<void> {
  const { query } = await import("../../lib/db");
  await query("TRUNCATE sales, variants, products, expenses RESTART IDENTITY CASCADE");
}
