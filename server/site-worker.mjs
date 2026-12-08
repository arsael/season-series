import { assets } from "../.runtime/assets.mjs";

const upstream = "https://season-series.arsael.workers.dev";
const security = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'; upgrade-insecure-requests",
};

function copyHeaders(source, names) {
  const headers = new Headers();
  for (const name of names) {
    const value = source.get(name);
    if (value) headers.set(name, value);
  }
  return headers;
}
function upstreamHeaders(request, origin) {
  const headers = copyHeaders(request.headers, ["content-type", "accept"]);
  const session = request.headers
    .get("cookie")
    ?.split(";")
    .map((value) => value.trim())
    .find((value) => /^season_session=[a-f0-9]{64}$/.test(value));
  if (session) headers.set("cookie", session);
  // Origin is checked before the trusted server-to-server hop.
  if (origin) headers.set("origin", upstream);
  return headers;
}
async function proxyApi(request, url) {
  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin)
    return Response.json(
      {
        error: {
          code: "origin_rejected",
          message: "Запрос должен исходить с сайта SEASON",
        },
      },
      { status: 403 },
    );
  try {
    const response = await fetch(
      new Request(new URL(url.pathname + url.search, upstream), {
        method: request.method,
        headers: upstreamHeaders(request, origin),
        body: ["GET", "HEAD"].includes(request.method)
          ? undefined
          : request.body,
        duplex: "half",
        redirect: "manual",
      }),
    );
    const headers = copyHeaders(response.headers, [
      "content-type",
      "set-cookie",
      "x-request-id",
    ]);
    headers.set("Cache-Control", "no-store");
    for (const [name, value] of Object.entries(security))
      headers.set(name, value);
    return new Response(response.body, { status: response.status, headers });
  } catch {
    return Response.json(
      {
        error: {
          code: "upstream_unavailable",
          message: "Сервис временно недоступен. Попробуйте ещё раз",
        },
      },
      { status: 503, headers: security },
    );
  }
}
function assetBody(request, file) {
  if (request.method === "HEAD") return null;
  return file.binary
    ? Uint8Array.from(atob(file.content), (c) => c.charCodeAt(0))
    : file.content;
}
function serveAsset(request, url) {
  if (!["GET", "HEAD"].includes(request.method))
    return new Response("Method not allowed", {
      status: 405,
      headers: security,
    });
  const file =
    assets[
      url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname
    ];
  if (!file)
    return new Response("Not found", { status: 404, headers: security });
  const immutable = ["/assets/", "/posters/"].some((prefix) =>
    url.pathname.startsWith(prefix),
  );
  const headers = {
    ...security,
    "Content-Type": file.type,
    "Cache-Control": immutable
      ? "public,max-age=86400"
      : "public,max-age=0,must-revalidate",
    ETag: file.etag,
  };
  if (request.headers.get("if-none-match") === file.etag)
    return new Response(null, { status: 304, headers });
  return new Response(assetBody(request, file), { headers });
}
export default {
  async fetch(request) {
    const url = new URL(request.url);
    return url.pathname.startsWith("/api/")
      ? proxyApi(request, url)
      : serveAsset(request, url);
  },
};
