import { mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const directory = "backups";
mkdirSync(directory, { recursive: true });

const stamp = new Date().toISOString().replace(/:/g, "-").replace(/\..+$/, "");
const file = `${directory}/fragranto-${stamp}.sql`;

const result = spawnSync(
  "docker",
  ["compose", "exec", "-T", "db", "pg_dump", "-U", "fragranto", "fragranto"],
  { maxBuffer: 64 * 1024 * 1024, encoding: "utf8" },
);

if (result.error) {
  console.error(`backup failed: ${result.error.message}`);
  process.exit(1);
}
if (result.status !== 0) {
  console.error(`backup failed (exit ${result.status})\n${result.stderr}`);
  process.exit(1);
}

writeFileSync(file, result.stdout);
console.log(`backup written: ${file}`);
