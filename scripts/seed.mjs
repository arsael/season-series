import pg from "pg";
import { readFile } from "node:fs/promises";
import { hashPassword } from "../server/security.mjs";
import { loadEnv } from "./env.mjs";
await loadEnv();
const client = new pg.Client({
  connectionString: process.env.ADMIN_DATABASE_URL || process.env.DATABASE_URL,
});
await client.connect();
try {
  await client.query("BEGIN");
  await client.query("SET LOCAL search_path TO season,public");
  const catalog = JSON.parse(
    await readFile(new URL("../data/catalog.json", import.meta.url), "utf8"),
  );
  for (const s of catalog.shows) {
    await client.query(
      "INSERT INTO shows(id,slug,title,original_title,summary,year,status,country,runtime,age_limit,rating,image_url,source_url,featured) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) ON CONFLICT(id) DO NOTHING",
      [
        s.id,
        s.slug,
        s.title,
        s.original_title,
        s.summary,
        s.year,
        s.status,
        s.country,
        s.runtime,
        s.age_limit,
        s.rating,
        s.image_url,
        s.source_url,
        s.featured,
      ],
    );
    for (const genre of s.genres) {
      const {
        rows: [g],
      } = await client.query(
        "INSERT INTO genres(name) VALUES($1) ON CONFLICT(name) DO UPDATE SET name=EXCLUDED.name RETURNING id",
        [genre],
      );
      await client.query(
        "INSERT INTO show_genres(show_id,genre_id) VALUES($1,$2) ON CONFLICT DO NOTHING",
        [s.id, g.id],
      );
    }
    for (const alias of [...new Set(s.aliases)])
      await client.query(
        "INSERT INTO aliases(show_id,name) VALUES($1,$2) ON CONFLICT DO NOTHING",
        [s.id, alias],
      );
    const seasons = new Map();
    for (const episode of s.episodes) {
      if (!seasons.has(episode.season)) {
        const {
          rows: [season],
        } = await client.query(
          "INSERT INTO seasons(show_id,number) VALUES($1,$2) ON CONFLICT(show_id,number) DO UPDATE SET number=EXCLUDED.number RETURNING id",
          [s.id, episode.season],
        );
        seasons.set(episode.season, season.id);
      }
      await client.query(
        "INSERT INTO episodes(season_id,number,name,airdate,runtime) VALUES($1,$2,$3,$4,$5) ON CONFLICT(season_id,number) DO NOTHING",
        [
          seasons.get(episode.season),
          episode.number,
          episode.name,
          episode.airdate,
          episode.runtime,
        ],
      );
    }
  }
  const password = await hashPassword("SeasonDemo2026!");
  for (const [email, name, role] of [
    ["viewer@season.example", "Алекс", "viewer"],
    ["editor@season.example", "Редактор", "editor"],
    ["other@season.example", "Саша", "viewer"],
  ]) {
    await client.query(
      "INSERT INTO users(email,name,password_hash,role) VALUES($1,$2,$3,$4) ON CONFLICT(email) DO NOTHING",
      [email, name, password, role],
    );
  }
  await client.query(
    "SELECT setval(pg_get_serial_sequence('season.shows','id'),GREATEST((SELECT max(id) FROM shows),100000))",
  );
  await client.query("COMMIT");
  console.log(
    JSON.stringify({
      event: "seed_complete",
      shows: catalog.shows.length,
      episodes: catalog.shows.reduce((sum, s) => sum + s.episodes.length, 0),
      demoAccounts: 3,
    }),
  );
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
