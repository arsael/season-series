import { createApp } from "./app.mjs";
import { nodeDatabase } from "./database.mjs";
import { loadEnv } from "../scripts/env.mjs";
await loadEnv();
const database = nodeDatabase(process.env.DATABASE_URL);
const app = createApp({ database });
const server = app.listen(Number(process.env.PORT) || 4318, "127.0.0.1", () =>
  console.log("SEASON API: http://127.0.0.1:4318"),
);
async function close() {
  server.close();
  await database.close();
}
process.on("SIGTERM", close);
process.on("SIGINT", close);
