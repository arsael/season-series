import express from "express";
import { transaction } from "./database.mjs";
import { listCatalog, showDetail } from "./catalog.mjs";
import {
  digest,
  hashPassword,
  verifyPassword,
  newToken,
  parseCookies,
  HttpError,
  integer,
  text,
} from "./security.mjs";

export function createApp({ database, log = console.log }) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use((req, res, next) => {
    req.requestId = crypto.randomUUID();
    res.set({
      "X-Request-Id": req.requestId,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Frame-Options": "DENY",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
      "Cache-Control": "no-store",
    });
    const started = Date.now();
    res.on("finish", () =>
      log(
        JSON.stringify({
          event: "http_request",
          requestId: req.requestId,
          method: req.method,
          path: req.path,
          status: res.statusCode,
          durationMs: Date.now() - started,
        }),
      ),
    );
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      const origin = req.get("origin");
      const host = req.get("host");
      if (origin) {
        let originHost;
        try {
          originHost = new URL(origin).host;
        } catch {
          originHost = "invalid";
        }
        if (originHost !== host)
          return res
            .status(403)
            .json({
              error: {
                code: "origin_rejected",
                message: "Запрос должен исходить с сайта SEASON",
              },
            });
      }
      if (!req.is("application/json"))
        return res
          .status(415)
          .json({
            error: { code: "json_required", message: "Ожидается JSON" },
          });
    }
    next();
  });
  app.use(express.json({ limit: "32kb", strict: true }));
  const route = (method, path, work, options = {}) =>
    app[method](path, async (req, res, next) => {
      try {
        const result = await transaction(
          database,
          req,
          (client, user) => work({ client, user, req, res }),
          options,
        );
        if (!res.headersSent) res.json({ data: result });
      } catch (error) {
        next(error);
      }
    });
  const cookie = (req, token) =>
    `season_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${req.secure || req.get("x-forwarded-proto") === "https" ? "; Secure" : ""}`;
  const signIn = async (client, user, req, res) => {
    const token = newToken();
    await client.query(
      "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '7 days')",
      [await digest(token), user.id],
    );
    res.setHeader("Set-Cookie", cookie(req, token));
    return { id: user.id, email: user.email, name: user.name, role: user.role };
  };
  route("get", "/api/health", async ({ client }) => {
    const {
      rows: [row],
    } = await client.query(
      "SELECT current_database() AS database, current_user AS role, version() AS version",
    );
    return {
      status: "ok",
      service: "season",
      database: "PostgreSQL",
      runtimeRole: row.role,
      version: row.version.split(" on ")[0],
    };
  });
  route("get", "/api/meta", async ({ client }) => {
    const [genres, stats] = await Promise.all([
      client.query(
        "SELECT g.id,g.name,count(sg.show_id)::integer AS count FROM genres g JOIN show_genres sg ON sg.genre_id=g.id GROUP BY g.id ORDER BY g.name",
      ),
      client.query("SELECT * FROM catalog_statistics"),
    ]);
    return { genres: genres.rows, statistics: stats.rows[0] };
  });
  route("get", "/api/catalog", async ({ client, user, req }) =>
    listCatalog(client, req.query, user),
  );
  route("get", "/api/shows/:slug", async ({ client, req }) =>
    showDetail(client, req.params.slug),
  );
  route("get", "/api/session", async ({ user }) => ({ user }));
  route("post", "/api/auth/login", async ({ client, req, res }) => {
    const email = text(req.body?.email, {
      min: 5,
      max: 254,
      name: "Email",
    }).toLowerCase();
    const password = text(req.body?.password, {
      min: 1,
      max: 128,
      name: "Пароль",
    });
    const key = await digest(`${req.ip}|${email}`);
    const {
      rows: [attempt],
    } = await client.query(
      "SELECT attempts FROM login_attempts WHERE key_hash=$1 AND started_at>now()-interval '15 minutes'",
      [key],
    );
    if (attempt?.attempts >= 10)
      throw new HttpError(
        429,
        "Слишком много попыток. Попробуйте через 15 минут",
        "rate_limited",
      );
    const {
      rows: [user],
    } = await client.query("SELECT * FROM users WHERE email=$1", [email]);
    const valid = user && (await verifyPassword(password, user.password_hash));
    if (!valid) {
      await client.query(
        "INSERT INTO login_attempts(key_hash,attempts) VALUES($1,1) ON CONFLICT(key_hash) DO UPDATE SET attempts=CASE WHEN login_attempts.started_at<now()-interval '15 minutes' THEN 1 ELSE login_attempts.attempts+1 END,started_at=CASE WHEN login_attempts.started_at<now()-interval '15 minutes' THEN now() ELSE login_attempts.started_at END",
        [key],
      );
      // Commit the failed-attempt counter; this is an expected authentication response.
      res.status(401);
      return { loginError: "Неверный email или пароль" };
    }
    await client.query("DELETE FROM login_attempts WHERE key_hash=$1", [key]);
    return { user: await signIn(client, user, req, res) };
  });
  route("post", "/api/auth/register", async ({ client, req, res }) => {
    const email = text(req.body?.email, {
      min: 5,
      max: 254,
      name: "Email",
    }).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new HttpError(400, "Укажите корректный email", "invalid_email");
    const name = text(req.body?.name, { min: 2, max: 60, name: "Имя" });
    const password = text(req.body?.password, {
      min: 10,
      max: 128,
      name: "Пароль",
    });
    const {
      rows: [user],
    } = await client.query(
      "INSERT INTO users(email,name,password_hash) VALUES($1,$2,$3) RETURNING id,email,name,role",
      [email, name, await hashPassword(password)],
    );
    res.status(201);
    return { user: await signIn(client, user, req, res) };
  });
  route("post", "/api/auth/logout", async ({ client, req, res }) => {
    const token = parseCookies(req.headers.cookie).season_session;
    if (token)
      await client.query("DELETE FROM sessions WHERE token_hash=$1", [
        await digest(token),
      ]);
    res.setHeader(
      "Set-Cookie",
      "season_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0",
    );
    return { signedOut: true };
  });
  route(
    "get",
    "/api/me/stats",
    async ({ client }) => {
      const { rows } = await client.query(
        "SELECT status,count(*)::integer AS count,sum(progress)::integer AS episodes FROM library GROUP BY status",
      );
      const {
        rows: [reaction],
      } = await client.query(
        "SELECT count(*) FILTER(WHERE value=1)::integer AS liked,count(*) FILTER(WHERE value=-1)::integer AS disliked FROM reactions",
      );
      return {
        statuses: Object.fromEntries(
          rows.map((r) => [r.status, { count: r.count, episodes: r.episodes }]),
        ),
        ...reaction,
      };
    },
    { authenticated: true },
  );
  route(
    "put",
    "/api/me/library/:showId",
    async ({ client, req }) => {
      const id = integer(req.params.showId, { min: 1, name: "Сериал" });
      const status = req.body?.status;
      if (!["planned", "watching", "completed", "dropped"].includes(status))
        throw new HttpError(
          400,
          "Неизвестный статус коллекции",
          "invalid_status",
        );
      const progress =
        req.body.progress === undefined
          ? null
          : integer(req.body.progress, {
              min: 0,
              max: 100000,
              name: "Просмотренные эпизоды",
            });
      const note =
        req.body.note === undefined
          ? null
          : text(req.body.note, { max: 500, name: "Заметка" });
      const {
        rows: [row],
      } = await client.query("SELECT * FROM set_library_entry($1,$2,$3,$4)", [
        id,
        status,
        progress,
        note,
      ]);
      return row;
    },
    { authenticated: true },
  );
  route(
    "delete",
    "/api/me/library/:showId",
    async ({ client, req }) => {
      const { rowCount } = await client.query(
        "DELETE FROM library WHERE show_id=$1",
        [integer(req.params.showId, { min: 1, name: "Сериал" })],
      );
      return { removed: rowCount > 0 };
    },
    { authenticated: true },
  );
  route(
    "put",
    "/api/me/reactions/:showId",
    async ({ client, user, req }) => {
      const id = integer(req.params.showId, { min: 1, name: "Сериал" });
      const value = integer(req.body?.value, {
        min: -1,
        max: 1,
        name: "Оценка",
      });
      if (value === 0)
        await client.query("DELETE FROM reactions WHERE show_id=$1", [id]);
      else
        await client.query(
          "INSERT INTO reactions(user_id,show_id,value) VALUES($1,$2,$3) ON CONFLICT(user_id,show_id) DO UPDATE SET value=EXCLUDED.value,updated_at=now()",
          [user.id, id, value],
        );
      return { show_id: id, value };
    },
    { authenticated: true },
  );
  route(
    "get",
    "/api/editor/shows",
    async ({ client, req, user }) =>
      listCatalog(client, { ...req.query, limit: 60 }, user),
    { editor: true },
  );
  route(
    "patch",
    "/api/editor/shows/:showId",
    async ({ client, req }) => {
      const id = integer(req.params.showId, { min: 1, name: "Сериал" });
      const title = text(req.body?.title, {
        min: 1,
        max: 120,
        name: "Название",
      });
      const summary = text(req.body?.summary, {
        min: 20,
        max: 2000,
        name: "Описание",
      });
      const age = integer(req.body?.age_limit, {
        min: 0,
        max: 18,
        name: "Возраст",
      });
      if (![0, 6, 12, 16, 18].includes(age))
        throw new HttpError(400, "Выберите возрастной рейтинг");
      const {
        rows: [show],
      } = await client.query(
        "UPDATE shows SET title=$1,summary=$2,age_limit=$3,updated_at=now() WHERE id=$4 RETURNING id,slug,title,summary,age_limit",
        [title, summary, age, id],
      );
      if (!show) throw new HttpError(404, "Сериал не найден");
      return show;
    },
    { editor: true },
  );
  app.use("/api", (_req, _res, next) =>
    next(new HttpError(404, "Такого API-метода нет", "not_found")),
  );
  app.use((error, req, res, _next) => {
    let status = error.status || 500;
    let message = error.message;
    let code = error.code || "internal_error";
    if (error.code === "23505") {
      status = 409;
      message = "Такая запись уже существует";
      code = "conflict";
    }
    if (error.code === "23503") {
      status = 404;
      message = "Связанная запись не найдена";
      code = "not_found";
    }
    if (error.code === "23514") {
      status = 422;
      message =
        "Значение нарушает ограничения данных. Проверьте число эпизодов и остальные поля";
      code = "constraint_violation";
    }
    if (error.code === "42501") {
      status = 403;
      message = "Недостаточно прав для этой операции";
      code = "forbidden";
    }
    if (status >= 500) {
      log(
        JSON.stringify({
          event: "request_error",
          requestId: req.requestId,
          code: error.code || error.name,
          message: error.message,
        }),
      );
      message = "Не удалось выполнить запрос. Попробуйте ещё раз";
      code = "internal_error";
    }
    res
      .status(status)
      .json({ error: { code, message, requestId: req.requestId } });
  });
  return app;
}
