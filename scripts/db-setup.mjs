import { readFileSync } from "node:fs";
import { Client } from "pg";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Deployed environments provide real env vars instead of .env.local.
}

const schema = readFileSync("db/schema.sql", "utf8");
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const TEST_DB = "fragranto_test";

async function connect(url) {
  let lastError;
  for (let attempt = 1; attempt <= 10; attempt++) {
    const client = new Client({ connectionString: url });
    try {
      await client.connect();
      return client;
    } catch (error) {
      lastError = error;
      await client.end().catch(() => {});
      console.log(`database not ready (attempt ${attempt}/10), retrying...`);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  throw lastError;
}

function swapDatabase(url, name) {
  const parsed = new URL(url);
  parsed.pathname = `/${name}`;
  return parsed.toString();
}

async function main() {
  const client = await connect(databaseUrl);
  await client.query(schema);
  await client.end();
  console.log("schema applied");

  const maintenance = await connect(swapDatabase(databaseUrl, "postgres"));
  const exists = await maintenance.query("SELECT 1 FROM pg_database WHERE datname = $1", [TEST_DB]);
  if (exists.rowCount === 0) {
    await maintenance.query(`CREATE DATABASE ${TEST_DB}`);
    console.log(`database ${TEST_DB} created`);
  }
  await maintenance.end();

  const testClient = await connect(swapDatabase(databaseUrl, TEST_DB));
  await testClient.query(schema);
  await testClient.end();
  console.log("test schema applied");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
