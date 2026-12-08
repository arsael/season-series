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

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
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
      const headers = new Headers();
      for (const name of ["content-type", "accept"]) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
      }
      const session = request.headers
        .get("cookie")
        ?.split(";")
        .map((value) => value.trim())
        .find((value) => /^season_session=[a-f0-9]{64}$/.test(value));
      if (session) headers.set("cookie", session);
      // The visitor's Origin is checked before the trusted server-to-server hop.
      if (origin) headers.set("origin", upstream);
      const target = new URL(url.pathname + url.search, upstream);
      try {
        const response = await fetch(
          new Request(target, {
            method: request.method,
            headers,
            body: ["GET", "HEAD"].includes(request.method)
              ? undefined
              : request.body,
            duplex: "half",
            redirect: "manual",
          }),
        );
        const resultHeaders = new Headers();
        for (const name of ["content-type", "set-cookie", "x-request-id"]) {
          const value = response.headers.get(name);
          if (value) resultHeaders.set(name, value);
        }
        resultHeaders.set("Cache-Control", "no-store");
        for (const [name, value] of Object.entries(security))
          resultHeaders.set(name, value);
        return new Response(response.body, {
          status: response.status,
          headers: resultHeaders,
        });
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
    if (!["GET", "HEAD"].includes(request.method))
      return new Response("Method not allowed", {
        status: 405,
        headers: security,
      });
    const file =
      assets[
        url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname
      ] || (url.pathname === "/" ? assets["/index.html"] : null);
    if (!file)
      return new Response("Not found", { status: 404, headers: security });
    const headers = {
      ...security,
      "Content-Type": file.type,
      "Cache-Control":
        url.pathname.startsWith("/assets/") ||
        url.pathname.startsWith("/posters/")
          ? "public,max-age=86400"
          : "public,max-age=0,must-revalidate",
      ETag: file.etag,
    };
    if (request.headers.get("if-none-match") === file.etag)
      return new Response(null, { status: 304, headers });
    return new Response(
      request.method === "HEAD"
        ? null
        : file.binary
          ? Uint8Array.from(atob(file.content), (c) => c.charCodeAt(0))
          : file.content,
      { headers },
    );
  },
};
