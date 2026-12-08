import express from "express";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.mjs";
import { nodeDatabase } from "./database.mjs";

if (!process.env.DATABASE_URL) throw Error("DATABASE_URL is required");
const databaseUrl = new URL(process.env.DATABASE_URL);
const ca = process.env.DATABASE_CA_CERT;
if (ca) {
  for (const name of ["sslmode", "sslrootcert", "sslcert", "sslkey"])
    databaseUrl.searchParams.delete(name);
}
const database = nodeDatabase(databaseUrl.href, {
  max: 3,
  ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {}),
});
const app = createApp({ database });
const directory = fileURLToPath(new URL("./client/", import.meta.url));
app.use((_req, res, next) => {
  res.set({
    "Content-Security-Policy":
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'; upgrade-insecure-requests",
    "Cache-Control": "public,max-age=0,must-revalidate",
  });
  next();
});
app.use(express.static(directory, { dotfiles: "deny", etag: true }));
app.use((_req, res) => res.status(404).send("Not found"));
const server = app.listen(Number(process.env.PORT) || 3000, "0.0.0.0", () => {
  console.log(JSON.stringify({ event: "season_started", hosting: "onreza" }));
});
async function close() {
  server.close();
  await database.close();
}
process.on("SIGTERM", close);
process.on("SIGINT", close);
