import EmbeddedPostgres from "embedded-postgres";
import pg from "pg";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
await mkdir(`${root}.local`, { recursive: true });
let secrets;
try {
  secrets = JSON.parse(await readFile(`${root}.local/database.json`, "utf8"));
} catch {
  secrets = {
    admin: randomBytes(24).toString("hex"),
    runtime: randomBytes(24).toString("hex"),
  };
  await writeFile(`${root}.local/database.json`, JSON.stringify(secrets), {
    mode: 0o600,
  });
}
const cluster = new EmbeddedPostgres({
  databaseDir: `${root}.local/pgdata`,
  user: "postgres",
  password: secrets.admin,
  port: 55432,
  persistent: true,
  authMethod: "scram-sha-256",
  postgresFlags: ["-h", "127.0.0.1", "-k", `${root}.local`],
  onLog: (message) => {
    if (/ready to accept|shutdown|ERROR|FATAL/.test(String(message)))
      console.log(String(message).trim());
  },
  onError: (message) => console.error(String(message).trim()),
});
if (!existsSync(`${root}.local/pgdata/PG_VERSION`)) await cluster.initialise();
await cluster.start();
const client = new pg.Client({
  host: "127.0.0.1",
  port: 55432,
  user: "postgres",
  password: secrets.admin,
  database: "postgres",
});
await client.connect();
for (const name of ["season", "season_test", "season_restore"]) {
  if (
    !(await client.query("SELECT 1 FROM pg_database WHERE datname=$1", [name]))
      .rows.length
  )
    await client.query(`CREATE DATABASE ${name}`);
}
await client.end();
await writeFile(
  `${root}.env`,
  `ADMIN_DATABASE_URL=postgresql://postgres:${secrets.admin}@127.0.0.1:55432/season\nDATABASE_URL=postgresql://season_runtime:${secrets.runtime}@127.0.0.1:55432/season\nRUNTIME_PASSWORD=${secrets.runtime}\nPORT=4318\n`,
  { mode: 0o600 },
);
console.log(
  "PostgreSQL ready on 127.0.0.1:55432; private credentials saved outside Git.",
);
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  await cluster.stop();
  process.exit(0);
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
await new Promise(() => {});
