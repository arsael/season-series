import { integer, HttpError } from "./security.mjs";

export const collectionValues = [
  "all",
  "planned",
  "watching",
  "completed",
  "dropped",
  "liked",
  "disliked",
];
export const sortOptions = {
  recommended: "s.featured DESC,s.rating DESC NULLS LAST,s.id",
  rating: "s.rating DESC NULLS LAST,s.id",
  newest: "s.year DESC,s.rating DESC NULLS LAST,s.id",
  title: "s.title ASC,s.id",
};
export const literalSearch = (value) => `%${value.replace(/[\\%_]/g, "\\$&")}%`;

export function catalogFilter(query, user) {
  const params = [];
  const conditions = [];
  const add = (value) => {
    params.push(value);
    return `$${params.length}`;
  };
  addSearchFilters(query, conditions, add);
  addCollectionFilter(query, user, conditions, add);
  if (query.sort && !Object.hasOwn(sortOptions, query.sort))
    throw new HttpError(400, "Неизвестная сортировка");
  return {
    params,
    where: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "",
    order: sortOptions[query.sort || "recommended"],
    page: integer(query.page || 1, { min: 1, max: 10000, name: "Страница" }),
    limit: integer(query.limit || 18, {
      min: 1,
      max: 60,
      name: "Размер страницы",
    }),
  };
}

export const showColumns = `s.*,
  coalesce((SELECT json_agg(g.name ORDER BY g.name) FROM show_genres sg JOIN genres g ON g.id=sg.genre_id WHERE sg.show_id=s.id),'[]') AS genres,
  (SELECT count(*)::integer FROM seasons se WHERE se.show_id=s.id) AS season_count,
  (SELECT count(*)::integer FROM episodes e JOIN seasons se ON se.id=e.season_id WHERE se.show_id=s.id) AS episode_count,
  (SELECT row_to_json(l) FROM library l WHERE l.show_id=s.id LIMIT 1) AS library,
  (SELECT r.value FROM reactions r WHERE r.show_id=s.id LIMIT 1) AS reaction`;

export async function listCatalog(client, query, user) {
  const f = catalogFilter(query, user);
  const count = await client.query(
    `SELECT count(*)::integer AS total FROM shows s ${f.where}`,
    f.params,
  );
  const params = [...f.params, f.limit, (f.page - 1) * f.limit];
  const rows = await client.query(
    `SELECT ${showColumns} FROM shows s ${f.where} ORDER BY ${f.order} LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  return {
    items: rows.rows,
    total: count.rows[0].total,
    page: f.page,
    limit: f.limit,
  };
}

export async function showDetail(client, slug) {
  const {
    rows: [show],
  } = await client.query(`SELECT ${showColumns} FROM shows s WHERE s.slug=$1`, [
    slug,
  ]);
  if (!show) throw new HttpError(404, "Сериал не найден", "not_found");
  const result = await client.query(
    "SELECT se.number AS season,e.id,e.number,e.name,e.airdate,e.runtime FROM seasons se JOIN episodes e ON e.season_id=se.id WHERE se.show_id=$1 ORDER BY se.number,e.number",
    [show.id],
  );
  const seasons = [];
  for (const episode of result.rows) {
    let season = seasons.find((s) => s.number === episode.season);
    if (!season) {
      season = { number: episode.season, episodes: [] };
      seasons.push(season);
    }
    season.episodes.push(episode);
  }
  return { ...show, seasons };
}

function addCollectionFilter(query, user, conditions, add) {
  const collection = query.collection || "all";
  if (!collectionValues.includes(collection))
    throw new HttpError(400, "Неизвестный список");
  if (collection !== "all") {
    if (!user)
      throw new HttpError(
        401,
        "Войдите, чтобы открыть свою коллекцию",
        "unauthorized",
      );
    const u = add(user.id);
    if (["liked", "disliked"].includes(collection))
      conditions.push(
        `EXISTS(SELECT 1 FROM reactions r WHERE r.show_id=s.id AND r.user_id=${u} AND r.value=${add(collection === "liked" ? 1 : -1)})`,
      );
    else
      conditions.push(
        `EXISTS(SELECT 1 FROM library l WHERE l.show_id=s.id AND l.user_id=${u} AND l.status=${add(collection)})`,
      );
  }
}

function addSearchFilters(query, conditions, add) {
  const q = typeof query.q === "string" ? query.q.trim() : "";
  if (q.length > 100)
    throw new HttpError(400, "Поисковый запрос слишком длинный");
  if (q) {
    const p = add(literalSearch(q));
    conditions.push(
      `(s.title ILIKE ${p} OR s.original_title ILIKE ${p} OR EXISTS(SELECT 1 FROM aliases a WHERE a.show_id=s.id AND a.name ILIKE ${p}))`,
    );
  }
  if (query.genre) {
    const p = add(String(query.genre));
    conditions.push(
      `EXISTS(SELECT 1 FROM show_genres sg JOIN genres g ON g.id=sg.genre_id WHERE sg.show_id=s.id AND g.name=${p})`,
    );
  }
  if (query.year) {
    conditions.push(
      `s.year>=${add(integer(query.year, { min: 1900, max: 2100, name: "Год" }))}`,
    );
  }
  if (query.rating) {
    conditions.push(
      `s.rating>=${add(integer(query.rating, { min: 0, max: 10, name: "Рейтинг" }))}`,
    );
  }
  if (query.status) {
    if (!["running", "ended", "upcoming"].includes(query.status))
      throw new HttpError(400, "Неизвестный статус сериала");
    conditions.push(`s.status=${add(query.status)}`);
  }
}
