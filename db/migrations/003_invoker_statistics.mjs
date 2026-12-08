export async function up(knex) {
  await knex.raw(
    "ALTER VIEW season.catalog_statistics SET (security_invoker=true)",
  );
}
export async function down(knex) {
  await knex.raw(
    "ALTER VIEW season.catalog_statistics RESET (security_invoker)",
  );
}
