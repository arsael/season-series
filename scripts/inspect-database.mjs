import pg from "pg";
import { writeFile } from "node:fs/promises";
import { loadEnv } from "./env.mjs";
await loadEnv();
const client = new pg.Client({
  connectionString: process.env.ADMIN_DATABASE_URL,
});
await client.connect();
try {
  const constraints = (
    await client.query(
      "SELECT c.relname AS table_name,k.conname,k.contype,pg_get_constraintdef(k.oid) AS definition FROM pg_constraint k JOIN pg_class c ON c.oid=k.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='season' ORDER BY c.relname,k.conname",
    )
  ).rows;
  const indexes = (
    await client.query(
      "SELECT tablename,indexname,indexdef FROM pg_indexes WHERE schemaname='season' ORDER BY tablename,indexname",
    )
  ).rows;
  const queries = [
    {
      name: "catalog_by_year",
      sql: "SELECT id,title,year FROM season.shows WHERE year>=2020 ORDER BY year DESC LIMIT 5",
    },
    {
      name: "genre_join",
      sql: "SELECT s.id,s.title FROM season.shows s JOIN season.show_genres sg ON sg.show_id=s.id JOIN season.genres g ON g.id=sg.genre_id WHERE g.name='Драма'",
    },
  ];
  const plans = [];
  for (const q of queries)
    plans.push({
      ...q,
      plan: (
        await client.query("EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) " + q.sql)
      ).rows[0]["QUERY PLAN"],
    });
  const result = {
    at: new Date().toISOString(),
    database: "local season, demonstration data only",
    constraints,
    indexes,
    plans,
  };
  await writeFile(
    new URL("../evidence/database-inspection.json", import.meta.url),
    JSON.stringify(result, null, 2),
  );
  console.log(
    JSON.stringify({
      event: "database_inspected",
      constraints: constraints.length,
      indexes: indexes.length,
      plans: plans.length,
    }),
  );
} finally {
  await client.end();
}
