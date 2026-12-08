export async function up(knex) {
  // Avoid Knex interpreting a regex question mark as a query placeholder.
  await knex.raw(
    "ALTER TABLE season.shows DROP CONSTRAINT shows_slug_check, ADD CONSTRAINT shows_slug_check CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')",
  );
}
export async function down(knex) {
  await knex.raw(
    "ALTER TABLE season.shows DROP CONSTRAINT shows_slug_check, ADD CONSTRAINT shows_slug_check CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')",
  );
}
