import knexFactory from "knex";
import pg from "pg";
import { loadEnv } from "./env.mjs";
await loadEnv();
const knex = knexFactory({ client: "pg" });
const client = new pg.Client({
  connectionString: process.env.ADMIN_DATABASE_URL,
});
await client.connect();
try {
  const original = knex
    .raw("SELECT 'the-bear' ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AS accepted")
    .toSQL()
    .toNative();
  const fixed = knex
    .raw("SELECT 'the-bear' ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AS accepted")
    .toSQL()
    .toNative();
  const before = await client.query(original.sql, original.bindings);
  const after = await client.query(fixed.sql, fixed.bindings);
  console.log(
    JSON.stringify(
      {
        kind: "isolated_reproduction",
        input: "the-bear",
        before: { sql: original.sql, ...before.rows[0] },
        after: { sql: fixed.sql, ...after.rows[0] },
        conclusion:
          "A literal question mark was parsed as a Knex placeholder inside a SQL regex. Capturing group avoids the collision.",
      },
      null,
      2,
    ),
  );
  if (before.rows[0].accepted !== false || after.rows[0].accepted !== true)
    throw Error("Reproduction did not match the observed defect");
} finally {
  await client.end();
  await knex.destroy();
}
