import { env } from "cloudflare:workers";
import { httpServerHandler } from "cloudflare:node";
import pg from "pg";
import { createApp } from "./app.mjs";
import { assets } from "../.runtime/assets.mjs";

const database = {
  async connection(work) {
    const connectionString =
      env.HYPERDRIVE?.connectionString || env.DATABASE_URL;
    if (!connectionString) throw Error("PostgreSQL binding is not configured");
    const client = new pg.Client({
      connectionString,
      connectionTimeoutMillis: 15000,
    });
    await client.connect();
    try {
      return await work(client);
    } finally {
      await client.end();
    }
  },
};
const app = createApp({ database });
app.listen(8123);
const handler = httpServerHandler({ port: 8123 });
const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' https://static.tvmaze.com data:; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'; upgrade-insecure-requests",
};
export default {
  async fetch(request, bindings, context) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/"))
      return handler.fetch(request, bindings, context);
    if (!["GET", "HEAD"].includes(request.method))
      return new Response("Method not allowed", {
        status: 405,
        headers: securityHeaders,
      });
    const file = assets[url.pathname] || assets["/index.html"];
    const headers = {
      ...securityHeaders,
      "Content-Type": file.type,
      "Cache-Control": url.pathname.startsWith("/assets/")
        ? "public,max-age=31536000,immutable"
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
