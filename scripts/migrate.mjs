import knexFactory from "knex";
import { loadEnv } from "./env.mjs";
import { fileURLToPath } from "node:url";
await loadEnv();
const knex = knexFactory({
  client: "pg",
  connection: process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL,
});
try {
  const [, files] = await knex.migrate.latest({
    directory: fileURLToPath(new URL("../db/migrations", import.meta.url)),
    loadExtensions: [".mjs"],
  });
  const role = "season_runtime";
  const found = await knex.raw("SELECT 1 FROM pg_roles WHERE rolname=?", [
    role,
  ]);
  if (!found.rows.length)
    await knex.raw(
      "CREATE ROLE season_runtime NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS",
    );
  await knex.raw("GRANT USAGE ON SCHEMA season TO season_runtime");
  await knex.raw(
    "GRANT SELECT ON ALL TABLES IN SCHEMA season TO season_runtime",
  );
  await knex.raw("REVOKE ALL ON season.audit_log FROM season_runtime");
  await knex.raw(
    "GRANT INSERT,UPDATE,DELETE ON season.users,season.sessions,season.login_attempts,season.library,season.reactions,season.shows,season.aliases,season.genres,season.show_genres,season.seasons,season.episodes TO season_runtime",
  );
  await knex.raw(
    "GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA season TO season_runtime",
  );
  await knex.raw(
    "GRANT EXECUTE ON FUNCTION season.set_library_entry(integer,text,integer,text),season.check_progress() TO season_runtime",
  );
  if (process.env.RUNTIME_PASSWORD) {
    const result = await knex.raw(
      "SELECT format('ALTER ROLE season_runtime LOGIN PASSWORD %L', ?::text) AS statement",
      [process.env.RUNTIME_PASSWORD],
    );
    await knex.raw(result.rows[0].statement);
  }
  console.log(
    JSON.stringify({ event: "migrations_applied", files, runtimeRole: role }),
  );
} finally {
  await knex.destroy();
}
