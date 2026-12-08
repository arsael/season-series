import pg from "pg";
import { spawn } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { loadEnv } from "./env.mjs";
await loadEnv();
const url = new URL(process.env.ADMIN_DATABASE_URL);
if (url.hostname !== "127.0.0.1" || url.pathname !== "/season")
  throw Error(
    "This demonstration restores only the isolated local season_restore database",
  );
const bindir = process.env.PG_BIN || "/opt/homebrew/opt/libpq/bin";
await mkdir(new URL("../evidence/private/", import.meta.url), {
  recursive: true,
});
const file = fileURLToPath(
  new URL("../evidence/private/season.dump", import.meta.url),
);
function command(name, args, database) {
  return new Promise((resolve, reject) => {
    const child = spawn(join(bindir, name), args, {
      env: {
        ...process.env,
        PGHOST: url.hostname,
        PGPORT: url.port,
        PGUSER: decodeURIComponent(url.username),
        PGPASSWORD: decodeURIComponent(url.password),
        PGDATABASE: database,
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let errors = "";
    child.stderr.on("data", (c) => (errors += c));
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0
        ? resolve()
        : reject(Error(`${name} exited ${code}: ${errors}`)),
    );
  });
}
const source = new pg.Client({ connectionString: url.href });
await source.connect();
const targetURL = new URL(url.href);
targetURL.pathname = "/season_restore";
const target = new pg.Client({ connectionString: targetURL.href });
await target.connect();
try {
  await target.query(
    "DROP SCHEMA IF EXISTS season CASCADE; DROP TABLE IF EXISTS public.knex_migrations,public.knex_migrations_lock",
  );
  await command(
    "pg_dump",
    ["--format=custom", "--no-owner", "--file", decodeURIComponent(file)],
    "season",
  );
  await command(
    "pg_restore",
    ["--no-owner", "--dbname=season_restore", decodeURIComponent(file)],
    "season_restore",
  );
  const tables = [
    "shows",
    "genres",
    "show_genres",
    "aliases",
    "seasons",
    "episodes",
    "users",
    "sessions",
    "library",
    "reactions",
    "audit_log",
    "login_attempts",
  ];
  const results = [];
  for (const table of tables) {
    const sql = `SELECT count(*)::integer AS rows,md5(coalesce(string_agg(row_to_json(t)::text,E'\\n' ORDER BY row_to_json(t)::text),'')) AS digest FROM season.${table} t`;
    const a = (await source.query(sql)).rows[0];
    const b = (await target.query(sql)).rows[0];
    results.push({
      table,
      source: a,
      restored: b,
      match: a.rows === b.rows && a.digest === b.digest,
    });
  }
  const summary = {
    at: new Date().toISOString(),
    method: "pg_dump custom format + pg_restore into independent database",
    postgres: (await source.query("SELECT version()")).rows[0].version,
    tables: results,
    allMatch: results.every((r) => r.match),
    dumpBytes: (
      await readFile(
        new URL("../evidence/private/season.dump", import.meta.url),
      )
    ).length,
  };
  await writeFile(
    new URL("../evidence/backup-restore.json", import.meta.url),
    JSON.stringify(summary, null, 2),
  );
  console.log(JSON.stringify(summary, null, 2));
  if (!summary.allMatch) throw Error("Restore verification failed");
} finally {
  await source.end();
  await target.end();
}
