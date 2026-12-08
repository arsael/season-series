import pg from "pg";
import { digest, parseCookies, HttpError } from "./security.mjs";

export function nodeDatabase(connectionString, { max = 8, ssl } = {}) {
  const pool = new pg.Pool({
    connectionString,
    ...(ssl ? { ssl } : {}),
    max,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 10000,
  });
  return {
    async connection(work) {
      const client = await pool.connect();
      try {
        return await work(client);
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

export async function transaction(
  database,
  request,
  work,
  { authenticated = false, editor = false } = {},
) {
  return database.connection(async (client) => {
    await client.query("BEGIN");
    try {
      await client.query("SET LOCAL search_path TO season, public");
      const token = parseCookies(request.headers.cookie).season_session;
      let user = null;
      if (token && /^[a-f0-9]{64}$/.test(token)) {
        const result = await client.query(
          "SELECT u.id, u.email, u.name, u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now()",
          [await digest(token)],
        );
        user = result.rows[0] || null;
      }
      if (authenticated && !user)
        throw new HttpError(
          401,
          "Войдите, чтобы сохранить изменения",
          "unauthorized",
        );
      if (editor && user?.role !== "editor")
        throw new HttpError(
          403,
          "Этот раздел доступен редактору каталога",
          "forbidden",
        );
      await client.query("SELECT set_config('app.user_id',$1,true)", [
        user?.id || "",
      ]);
      const result = await work(client, user);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  });
}
