import { readFile } from "node:fs/promises";
export async function up(knex) {
  await knex.raw(
    await readFile(new URL("../schema.sql", import.meta.url), "utf8"),
  );
}
export async function down(knex) {
  await knex.raw("DROP SCHEMA IF EXISTS season CASCADE");
}
