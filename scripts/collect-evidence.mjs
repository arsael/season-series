import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
const origin =
  process.env.SEASON_ORIGIN || "https://season-series-arsael-ovvl.onreza.app";
if (
  !/^https:\/\/(season-series-arsael-ovvl\.onreza\.app|season-series\.arsael\.workers\.dev|season-series\.pages\.dev)$/.test(
    origin,
  )
)
  throw Error("Use an explicitly owned SEASON deployment");
const start = Date.now();
const records = [];
const frames = [];
let cookie = "";
function output(value) {
  const s = value + "\r\n";
  frames.push([(Date.now() - start) / 1000, "o", s]);
  console.log(value);
}
async function call(
  method,
  path,
  body,
  expected = 200,
  { anonymous = false } = {},
) {
  output(`$ ${method} ${path}`);
  const response = await fetch(origin + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      ...(!anonymous && cookie ? { Cookie: cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(25000),
  });
  const json = await response.json();
  assert.equal(
    response.status,
    expected,
    `${method} ${path}: ${JSON.stringify(json)}`,
  );
  const setCookie = response.headers
    .getSetCookie()
    .find((value) => value.startsWith("season_session="));
  if (setCookie && !anonymous) cookie = setCookie.split(";")[0];
  const result = {
    method,
    path,
    status: response.status,
    data: json.data ?? json.error,
  };
  records.push(result);
  output(
    `HTTP ${response.status}  ${JSON.stringify(result.data).slice(0, 600)}`,
  );
  await delay(1100);
  return json.data;
}
await mkdir(new URL("../evidence/", import.meta.url), { recursive: true });
output("SEASON · реальная проверка опубликованного API");
output(origin);
const health = await call("GET", "/api/health");
assert.equal(health.runtimeRole, "season_runtime");
const meta = await call("GET", "/api/meta");
assert.equal(meta.statistics.shows, 18);
assert.equal(meta.statistics.episodes, 516);
const search = await call("GET", "/api/catalog?q=Severance");
assert.equal(search.total, 1);
const show = await call("GET", "/api/shows/severance");
assert.equal(show.episode_count, 19);
await call("POST", "/api/auth/login", {
  email: "viewer@season.example",
  password: "SeasonDemo2026!",
});
await call("PUT", `/api/me/library/${show.id}`, {
  status: "watching",
  progress: 3,
  note: "Демо: остановился на третьей серии.",
});
await call("PUT", `/api/me/reactions/${show.id}`, { value: 1 });
const persisted = await call("GET", "/api/shows/severance");
assert.equal(persisted.library.progress, 3);
assert.equal(persisted.reaction, 1);
await call("GET", "/api/catalog?collection=watching");
const anon = await call("GET", "/api/shows/severance", undefined, 200, {
  anonymous: true,
});
assert.equal(anon.library, null);
assert.equal(anon.reaction, null);
await call("GET", "/api/editor/shows", undefined, 403);
await call(
  "PUT",
  `/api/me/library/${show.id}`,
  { status: "watching", progress: 1000 },
  422,
);
const unchanged = await call("GET", "/api/shows/severance");
assert.equal(unchanged.library.progress, 3);
await call("POST", "/api/auth/logout", {});
cookie = "";
await call("POST", "/api/auth/login", {
  email: "editor@season.example",
  password: "SeasonDemo2026!",
});
await call("PATCH", `/api/editor/shows/${show.id}`, {
  title: show.title,
  summary: show.summary,
  age_limit: show.age_limit,
});
await call("POST", "/api/auth/logout", {});
cookie = "";
await call("GET", "/api/me/stats", undefined, 401);
output(
  "Проверено: поиск → вход → сохранение → чтение → изоляция → права → rollback.",
);
const summary = {
  at: new Date().toISOString(),
  origin,
  checks: records.length,
  passed: true,
  durationSeconds: (Date.now() - start) / 1000,
  records,
};
await writeFile(
  new URL("../evidence/deployed-api.json", import.meta.url),
  JSON.stringify(summary, null, 2),
);
const header = {
  version: 2,
  width: 105,
  height: 30,
  timestamp: Math.floor(start / 1000),
  title: "SEASON · реальное API",
  env: { TERM: "xterm-256color" },
};
await writeFile(
  new URL("../evidence/demo.cast", import.meta.url),
  [header, ...frames].map((x) => JSON.stringify(x)).join("\n") + "\n",
);
console.log(
  JSON.stringify({
    passed: true,
    checks: records.length,
    durationSeconds: summary.durationSeconds,
  }),
);
