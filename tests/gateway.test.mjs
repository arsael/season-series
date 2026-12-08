import { test, mock } from "node:test";
import assert from "node:assert/strict";
import gateway from "../server/site-worker.mjs";
const origin = "https://season-series-arsael-ovvl.onreza.app";

test("public gateway rejects foreign-origin writes before contacting backend", async () => {
  const fetch = mock.method(globalThis, "fetch", () => {
    throw Error("must not fetch");
  });
  try {
    const response = await gateway.fetch(
      new Request(origin + "/api/auth/login", {
        method: "POST",
        headers: {
          Origin: "https://untrusted.example",
          "Content-Type": "application/json",
        },
        body: "{}",
      }),
    );
    assert.equal(response.status, 403);
    assert.equal(fetch.mock.callCount(), 0);
  } finally {
    fetch.mock.restore();
  }
});
test("public gateway forwards same-origin session and returns HttpOnly cookie", async () => {
  let forwarded;
  const fetch = mock.method(globalThis, "fetch", async (request) => {
    forwarded = request;
    return Response.json(
      { data: { signedIn: true } },
      {
        headers: {
          "Set-Cookie":
            "season_session=demo; HttpOnly; Secure; SameSite=Lax; Path=/",
        },
      },
    );
  });
  try {
    const response = await gateway.fetch(
      new Request(origin + "/api/auth/login", {
        method: "POST",
        headers: {
          Origin: origin,
          Cookie: `season_session=${"a".repeat(64)}; platform_session=private`,
          "oai-authenticated-user-email": "private@example.invalid",
          "Content-Type": "application/json",
        },
        body: "{}",
      }),
    );
    assert.equal(response.status, 200);
    assert.equal(
      forwarded.url,
      "https://season-series.arsael.workers.dev/api/auth/login",
    );
    assert.equal(
      forwarded.headers.get("origin"),
      "https://season-series.arsael.workers.dev",
    );
    assert.equal(
      forwarded.headers.get("cookie"),
      `season_session=${"a".repeat(64)}`,
    );
    assert.equal(forwarded.headers.get("oai-authenticated-user-email"), null);
    assert.match(response.headers.get("set-cookie"), /HttpOnly/);
    assert.equal(response.headers.get("cache-control"), "no-store");
  } finally {
    fetch.mock.restore();
  }
});
test("public gateway preserves query parameters and read responses", async () => {
  let forwarded;
  const fetch = mock.method(globalThis, "fetch", async (request) => {
    forwarded = request;
    return Response.json({ data: { total: 1 } });
  });
  try {
    const response = await gateway.fetch(
      new Request(origin + "/api/catalog?q=Severance"),
    );
    assert.equal(new URL(forwarded.url).search, "?q=Severance");
    assert.equal((await response.json()).data.total, 1);
  } finally {
    fetch.mock.restore();
  }
});
test("public gateway sanitizes upstream connection failures", async () => {
  const fetch = mock.method(globalThis, "fetch", async () => {
    throw Error("sensitive internal details");
  });
  try {
    const response = await gateway.fetch(new Request(origin + "/api/health"));
    assert.equal(response.status, 503);
    assert.equal((await response.text()).includes("sensitive"), false);
  } finally {
    fetch.mock.restore();
  }
});
test("static delivery has CSP, ETag and a bodyless HEAD", async () => {
  const response = await gateway.fetch(new Request(origin + "/"));
  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-security-policy"),
    /script|default-src/,
  );
  const etag = response.headers.get("etag");
  const cached = await gateway.fetch(
    new Request(origin + "/", { headers: { "If-None-Match": etag } }),
  );
  assert.equal(cached.status, 304);
  const head = await gateway.fetch(
    new Request(origin + "/", { method: "HEAD" }),
  );
  assert.equal(await head.text(), "");
});
test("cached JPEG is delivered as binary and unknown assets return 404", async () => {
  const response = await gateway.fetch(
    new Request(origin + "/posters/44933.jpg"),
  );
  const bytes = new Uint8Array(await response.arrayBuffer());
  assert.equal(response.headers.get("content-type"), "image/jpeg");
  assert.equal(bytes[0], 255);
  assert.equal(bytes[1], 216);
  assert.equal(bytes.length, 15101);
  assert.equal(
    (await gateway.fetch(new Request(origin + "/assets/missing.js"))).status,
    404,
  );
  assert.equal(
    (
      await gateway.fetch(
        new Request(origin + "/", { method: "POST", body: "{}" }),
      )
    ).status,
    405,
  );
});
