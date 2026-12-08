import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hashPassword,
  verifyPassword,
  digest,
  newToken,
  integer,
  text,
  parseCookies,
} from "../server/security.mjs";
import { catalogFilter, literalSearch } from "../server/catalog.mjs";

test("password is salted, can be verified and rejects a different password", async () => {
  const hash = await hashPassword("a very good password");
  assert.notEqual(hash, await hashPassword("a very good password"));
  assert.equal(await verifyPassword("a very good password", hash), true);
  assert.equal(await verifyPassword("wrong", hash), false);
  assert.equal(await verifyPassword("anything", "invalid-format"), false);
});
test("tokens use 256 random bits and only their hash is persisted", async () => {
  const a = newToken(),
    b = newToken();
  assert.match(a, /^[a-f0-9]{64}$/);
  assert.notEqual(a, b);
  assert.notEqual(await digest(a), a);
  assert.equal((await digest(a)).length, 64);
});
for (const bad of [
  null,
  true,
  {},
  [],
  [2],
  "",
  " ",
  undefined,
  "1.5",
  -1,
  Number.NaN,
  Infinity,
])
  test(`integer rejects invalid input ${JSON.stringify(bad)}`, () =>
    assert.throws(() => integer(bad, { min: 0, max: 10 }), /целое число/));
test("integer accepts a bounded number or its unambiguous string representation", () => {
  assert.equal(integer(3), 3);
  assert.equal(integer("3"), 3);
  assert.equal(integer("0"), 0);
});
test("text has explicit type and length limits", () => {
  assert.equal(text("  hello  ", { max: 5 }), "hello");
  assert.throws(() => text([]));
  assert.throws(() => text("x", { min: 2 }));
  assert.throws(() => text("xxxx", { max: 3 }));
});
test("cookie parsing does not require browser APIs", () =>
  assert.deepEqual(parseCookies("foo=bar; season_session=abcd"), {
    foo: "bar",
    season_session: "abcd",
  }));
test("SQL wildcard characters are treated as literal search characters", () =>
  assert.equal(
    literalSearch("50%_off\\"),
    " %".trimStart().slice(0, 0) + "%50\\%\\_off\\\\%",
  ));
test("catalog filter parameterizes untrusted search and genre values", () => {
  const f = catalogFilter(
    { q: "'; DROP TABLE shows; --", genre: "x' OR 1=1 --" },
    null,
  );
  assert.equal(f.where.includes("DROP"), false);
  assert.equal(f.where.includes("OR 1=1"), false);
  assert.equal(f.params.length, 2);
});
test("unknown sort cannot become a SQL expression", () =>
  assert.throws(
    () => catalogFilter({ sort: "rating; DROP TABLE users" }, null),
    /сортировка/,
  ));
test("private collection requires a session", () =>
  assert.throws(
    () => catalogFilter({ collection: "planned" }, null),
    (error) => error.status === 401,
  ));
test("page size is bounded", () =>
  assert.throws(() => catalogFilter({ limit: 1000 }, null), /Размер страницы/));
