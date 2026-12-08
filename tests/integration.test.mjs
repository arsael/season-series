import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import pg from "pg";
import request from "supertest";
import { loadEnv } from "../scripts/env.mjs";
import { nodeDatabase } from "../server/database.mjs";
import { createApp } from "../server/app.mjs";
const exec = promisify(execFile);
let admin, database, app, viewer, other, editor, show;
const password = "SeasonDemo2026!";
async function login(email) {
  const agent = request.agent(app);
  const response = await agent
    .post("/api/auth/login")
    .send({ email, password });
  assert.equal(response.status, 200);
  return agent;
}
before(async () => {
  await loadEnv();
  const adminURL = new URL(process.env.ADMIN_DATABASE_URL);
  adminURL.pathname = "/season_test";
  const runtimeURL = new URL(process.env.DATABASE_URL);
  runtimeURL.pathname = "/season_test";
  assert.equal(
    adminURL.hostname,
    "127.0.0.1",
    "Integration suite only resets an explicitly local test database",
  );
  admin = new pg.Client({ connectionString: adminURL.href });
  await admin.connect();
  await admin.query(
    "DROP SCHEMA IF EXISTS season CASCADE; DROP TABLE IF EXISTS public.knex_migrations,public.knex_migrations_lock",
  );
  const env = {
    ...process.env,
    ADMIN_DATABASE_URL: adminURL.href,
    DATABASE_URL: runtimeURL.href,
  };
  await exec(process.execPath, ["scripts/migrate.mjs"], { env });
  await exec(process.execPath, ["scripts/seed.mjs"], { env });
  database = nodeDatabase(runtimeURL.href);
  app = createApp({ database, log: () => {} });
  viewer = await login("viewer@season.example");
  other = await login("other@season.example");
  editor = await login("editor@season.example");
  show = (await request(app).get("/api/shows/severance")).body.data;
});
after(async () => {
  if (database) await database.close();
  if (admin) await admin.end();
});

test("health confirms PostgreSQL and a restricted runtime role", async () => {
  const r = await request(app).get("/api/health");
  assert.equal(r.status, 200);
  assert.equal(r.body.data.database, "PostgreSQL");
  assert.equal(r.body.data.runtimeRole, "season_runtime");
});
test("public catalogue contains actual seeded series", async () => {
  const r = await request(app).get("/api/catalog");
  assert.equal(r.status, 200);
  assert.equal(r.body.data.total, 18);
  assert.equal(r.body.data.items.length, 18);
  assert.equal(r.body.data.items[0].slug, "severance");
});
test("search resolves both Russian and original names", async () => {
  for (const q of ["Разделение", "Severance"]) {
    const r = await request(app).get("/api/catalog").query({ q });
    assert.equal(r.body.data.total, 1);
    assert.equal(r.body.data.items[0].slug, "severance");
  }
});
test("filters combine genre, year and rating", async () => {
  const r = await request(app)
    .get("/api/catalog")
    .query({ genre: "Драма", year: 2020, rating: 8 });
  assert.ok(r.body.data.total > 0);
  for (const s of r.body.data.items) {
    assert.ok(s.year >= 2020);
    assert.ok(Number(s.rating) >= 8);
    assert.ok(s.genres.includes("Драма"));
  }
});
test("SQL injection search is a literal value and cannot destroy tables", async () => {
  const r = await request(app)
    .get("/api/catalog")
    .query({ q: "'; DROP TABLE season.shows; --" });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.total, 0);
  assert.equal(
    (await admin.query("SELECT count(*)::integer n FROM season.shows")).rows[0]
      .n,
    18,
  );
});
test("SQL wildcard search does not unexpectedly match every title", async () => {
  const r = await request(app).get("/api/catalog").query({ q: "%" });
  assert.equal(r.body.data.total, 0);
});
test("pagination has stable disjoint boundaries", async () => {
  const a = (
    await request(app).get("/api/catalog").query({ limit: 5, page: 1 })
  ).body.data;
  const b = (
    await request(app).get("/api/catalog").query({ limit: 5, page: 2 })
  ).body.data;
  assert.equal(a.total, b.total);
  assert.equal(a.items.length, 5);
  assert.equal(b.items.length, 5);
  assert.equal(
    a.items.some((s) => b.items.some((t) => t.id === s.id)),
    false,
  );
});
test("detail includes seasons and episodes in their actual order", async () => {
  assert.equal(show.slug, "severance");
  assert.ok(show.seasons.length > 0);
  assert.equal(
    show.episode_count,
    show.seasons.reduce((sum, s) => sum + s.episodes.length, 0),
  );
  assert.equal(show.seasons[0].episodes[0].number, 1);
});
test("unknown series returns a controlled 404", async () => {
  const r = await request(app).get("/api/shows/not-a-series");
  assert.equal(r.status, 404);
  assert.equal(r.body.error.code, "not_found");
});
test("invalid pagination returns a controlled 400", async () =>
  assert.equal(
    (await request(app).get("/api/catalog").query({ limit: 1000 })).status,
    400,
  ));
test("unauthenticated personal writes return 401", async () =>
  assert.equal(
    (
      await request(app)
        .put(`/api/me/library/${show.id}`)
        .send({ status: "planned" })
    ).status,
    401,
  ));
test("login sets HttpOnly and SameSite cookie", async () => {
  const r = await request(app)
    .post("/api/auth/login")
    .send({ email: "viewer@season.example", password });
  assert.equal(r.status, 200);
  assert.match(r.headers["set-cookie"][0], /HttpOnly/);
  assert.match(r.headers["set-cookie"][0], /SameSite=Lax/);
  assert.equal("password_hash" in r.body.data.user, false);
});
test("incorrect password does not create a session", async () => {
  const r = await request(app)
    .post("/api/auth/login")
    .send({ email: "viewer@season.example", password: "wrong" });
  assert.equal(r.status, 401);
  assert.equal(r.headers["set-cookie"], undefined);
});
test("registration creates a viewer and prevents duplicate email", async () => {
  const body = {
    name: "Тестовый зритель",
    email: "new-user@season.example",
    password: "LongTestPassword!",
  };
  const r = await request(app).post("/api/auth/register").send(body);
  assert.equal(r.status, 201);
  assert.equal(r.body.data.user.role, "viewer");
  assert.equal(
    (await request(app).post("/api/auth/register").send(body)).status,
    409,
  );
});
test("registration validates email and password length", async () => {
  const r = await request(app)
    .post("/api/auth/register")
    .send({ name: "Tester", email: "wrong-email", password: "short" });
  assert.equal(r.status, 400);
});
test("origin mismatch is rejected before a database mutation", async () => {
  const r = await viewer
    .put(`/api/me/library/${show.id}`)
    .set("Origin", "https://foreign.example")
    .send({ status: "planned" });
  assert.equal(r.status, 403);
  assert.equal(r.body.error.code, "origin_rejected");
});
test("add and update personal collection are persisted", async () => {
  const r = await viewer
    .put(`/api/me/library/${show.id}`)
    .send({ status: "planned" });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.status, "planned");
  const detail = (await viewer.get("/api/shows/severance")).body.data;
  assert.equal(detail.library.status, "planned");
});
test("upsert does not duplicate a collection entry", async () => {
  await viewer.put(`/api/me/library/${show.id}`).send({ status: "planned" });
  const r = await viewer.get("/api/catalog").query({ collection: "planned" });
  assert.equal(r.body.data.items.filter((s) => s.id === show.id).length, 1);
});
test("progress update and private note survive a subsequent read", async () => {
  const r = await viewer
    .put(`/api/me/library/${show.id}`)
    .send({
      status: "watching",
      progress: 3,
      note: "Сохранить для следующего вечера",
    });
  assert.equal(r.status, 200);
  const d = (await viewer.get("/api/shows/severance")).body.data;
  assert.equal(d.library.progress, 3);
  assert.equal(d.library.note, "Сохранить для следующего вечера");
});
test("second user and anonymous visitors cannot read first user private data", async () => {
  for (const agent of [other, request(app)]) {
    const d = (await agent.get("/api/shows/severance")).body.data;
    assert.equal(d.library, null);
    assert.equal(d.reaction, null);
  }
});
test("second user cannot mutate the first users entry by sending an actor id", async () => {
  const first = (await viewer.get("/api/session")).body.data.user.id;
  await other
    .put(`/api/me/library/${show.id}`)
    .send({ status: "dropped", user_id: first });
  assert.equal(
    (await viewer.get("/api/shows/severance")).body.data.library.status,
    "watching",
  );
  assert.equal(
    (await other.get("/api/shows/severance")).body.data.library.status,
    "dropped",
  );
});
test("progress beyond the episode count is rejected by PostgreSQL and rolled back", async () => {
  const before = (await viewer.get("/api/shows/severance")).body.data.library;
  const r = await viewer
    .put(`/api/me/library/${show.id}`)
    .send({ status: "watching", progress: show.episode_count + 1 });
  assert.equal(r.status, 422);
  const after = (await viewer.get("/api/shows/severance")).body.data.library;
  assert.equal(after.progress, before.progress);
});
test("completed state fills progress using the database trigger", async () => {
  const r = await viewer
    .put(`/api/me/library/${show.id}`)
    .send({ status: "completed" });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.progress, show.episode_count);
});
test("notes exceeding the limit are rejected", async () =>
  assert.equal(
    (
      await viewer
        .put(`/api/me/library/${show.id}`)
        .send({ status: "planned", note: "x".repeat(501) })
    ).status,
    400,
  ));
test("unknown collection status is rejected", async () =>
  assert.equal(
    (
      await viewer
        .put(`/api/me/library/${show.id}`)
        .send({ status: "something" })
    ).status,
    400,
  ));
test("foreign key prevents adding a nonexistent series", async () =>
  assert.equal(
    (await viewer.put("/api/me/library/999999").send({ status: "planned" }))
      .status,
    404,
  ));
test("reaction is unique and can be changed or removed", async () => {
  for (const value of [1, -1, 0]) {
    const r = await viewer.put(`/api/me/reactions/${show.id}`).send({ value });
    assert.equal(r.status, 200);
    assert.equal(
      (await viewer.get("/api/shows/severance")).body.data.reaction,
      value || null,
    );
  }
});
test("concurrent identical reactions cannot create duplicate rows", async () => {
  const responses = await Promise.all(
    Array.from({ length: 6 }, () =>
      viewer.put(`/api/me/reactions/${show.id}`).send({ value: 1 }),
    ),
  );
  assert.ok(responses.every((r) => r.status === 200));
  const id = (await viewer.get("/api/session")).body.data.user.id;
  const r = await admin.query(
    "SELECT count(*)::integer n FROM season.reactions WHERE user_id=$1 AND show_id=$2",
    [id, show.id],
  );
  assert.equal(r.rows[0].n, 1);
});
test("viewer cannot open editor endpoints", async () =>
  assert.equal((await viewer.get("/api/editor/shows")).status, 403));
test("editor can update a card and public read reflects it", async () => {
  const r = await editor
    .patch(`/api/editor/shows/${show.id}`)
    .send({ title: "Разделение", summary: show.summary, age_limit: 18 });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.title, "Разделение");
  assert.equal(
    (await request(app).get("/api/shows/severance")).body.data.age_limit,
    18,
  );
});
test("database RLS is enabled and forced for both private tables", async () => {
  const r = await admin.query(
    "SELECT relname,relrowsecurity,relforcerowsecurity FROM pg_class WHERE relnamespace='season'::regnamespace AND relname IN ('library','reactions')",
  );
  assert.equal(r.rows.length, 2);
  assert.ok(r.rows.every((r) => r.relrowsecurity && r.relforcerowsecurity));
});
test("runtime role cannot read audit trail or create tables", async () => {
  for (const sql of [
    "SELECT * FROM season.audit_log",
    "CREATE TABLE season.forbidden_table(id int)",
  ]) {
    await admin.query("BEGIN");
    await admin.query("SET LOCAL ROLE season_runtime");
    await assert.rejects(
      () => admin.query(sql),
      (error) => error.code === "42501",
    );
    await admin.query("ROLLBACK");
  }
});
test("row-level security rejects direct cross-user insert even outside the API", async () => {
  const users = (
    await admin.query(
      "SELECT id FROM season.users WHERE email IN ('viewer@season.example','other@season.example') ORDER BY email",
    )
  ).rows;
  await admin.query("BEGIN");
  await admin.query("SET LOCAL ROLE season_runtime");
  await admin.query("SELECT set_config('app.user_id',$1,true)", [users[0].id]);
  await assert.rejects(
    () =>
      admin.query(
        "INSERT INTO season.library(user_id,show_id,status) VALUES($1,$2,$3)",
        [users[1].id, show.id, "planned"],
      ),
    (error) => error.code === "42501",
  );
  await admin.query("ROLLBACK");
});
test("database trigger writes a minimal audit event without note contents", async () => {
  const r = await admin.query(
    "SELECT * FROM season.audit_log WHERE entity='library' LIMIT 1",
  );
  assert.equal(r.rows.length, 1);
  assert.equal("note" in r.rows[0], false);
});
test("collection statistics only describe the signed-in user", async () => {
  const r = await viewer.get("/api/me/stats");
  assert.equal(r.status, 200);
  assert.equal(r.body.data.statuses.completed.count, 1);
});
test("remove only affects the current users collection", async () => {
  assert.equal(
    (await viewer.delete(`/api/me/library/${show.id}`).send({})).status,
    200,
  );
  assert.equal(
    (await viewer.get("/api/shows/severance")).body.data.library,
    null,
  );
  assert.ok((await other.get("/api/shows/severance")).body.data.library);
});
test("logout invalidates the session token", async () => {
  const agent = await login("viewer@season.example");
  await agent.post("/api/auth/logout").send({});
  assert.equal((await agent.get("/api/session")).body.data.user, null);
  assert.equal((await agent.get("/api/me/stats")).status, 401);
});
test("unknown API methods return a JSON 404", async () => {
  const r = await request(app).get("/api/nonexistent");
  assert.equal(r.status, 404);
  assert.equal(r.body.error.code, "not_found");
});
