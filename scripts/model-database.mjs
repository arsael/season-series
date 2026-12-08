import pg from "pg";
import { writeFile, mkdir } from "node:fs/promises";
import { loadEnv } from "./env.mjs";
await loadEnv();
const client = new pg.Client({
  connectionString: process.env.ADMIN_DATABASE_URL,
});
await client.connect();
const { rows } =
  await client.query(`SELECT c.relname AS table_name,a.attname AS name,format_type(a.atttypid,a.atttypmod) AS type,a.attnotnull AS required,
EXISTS(SELECT 1 FROM pg_constraint k WHERE k.conrelid=c.oid AND k.contype='p' AND a.attnum=ANY(k.conkey)) AS pk,
EXISTS(SELECT 1 FROM pg_constraint k WHERE k.conrelid=c.oid AND k.contype='f' AND a.attnum=ANY(k.conkey)) AS fk
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_attribute a ON a.attrelid=c.oid
WHERE n.nspname='season' AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped ORDER BY c.relname,a.attnum`);
await client.end();
const tables = Object.groupBy(rows, (r) => r.table_name);
await mkdir(new URL("../docs/diagrams/", import.meta.url), { recursive: true });
await writeFile(
  new URL("../docs/database-model.json", import.meta.url),
  JSON.stringify(
    {
      at: new Date().toISOString(),
      source: "PostgreSQL pg_catalog, actual local season schema",
      tables,
    },
    null,
    2,
  ),
);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const positions = {
  genres: [30, 90],
  show_genres: [400, 90],
  aliases: [30, 340],
  seasons: [30, 590],
  episodes: [30, 840],
  shows: [400, 340],
  library: [770, 90],
  reactions: [770, 390],
  audit_log: [770, 680],
  users: [1140, 90],
  sessions: [1140, 390],
  login_attempts: [1140, 680],
};
const connections = [
  ["show_genres", "genres"],
  ["show_genres", "shows"],
  ["aliases", "shows"],
  ["seasons", "shows"],
  ["episodes", "seasons"],
  ["library", "shows"],
  ["library", "users"],
  ["reactions", "shows"],
  ["reactions", "users"],
  ["sessions", "users"],
];
const head = (title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1520" height="1120" viewBox="0 0 1520 1120" role="img"><title>${title}</title><rect width="1520" height="1120" fill="#111217"/><style>text{font-family:Arial,sans-serif;fill:#ededf2}.title{font-size:27px;font-weight:bold}.field{font-size:16px}.name{font-size:20px;font-weight:bold}.edge{fill:none;stroke:#8c9eb6;stroke-width:2}.box{fill:#20232d;stroke:#455166;stroke-width:1.5}</style><text x="30" y="46" class="title">${title}</text><text x="30" y="1090" font-size="15">N → 1: линия связи направлена к родителю; PK — первичный ключ, FK — внешний ключ. Извлечено из PostgreSQL.</text>`;
for (const physical of [false, true]) {
  let svg = head(
    physical
      ? "SEASON · физическая модель PostgreSQL"
      : "SEASON · логическая модель / ERD",
  );
  for (const [from, to] of connections) {
    const [x, y] = positions[from];
    const [tx, ty] = positions[to];
    svg += `<path class="edge" d="M ${x + 160} ${y + 30} C ${x + 160} ${ty + 30},${tx + 160} ${y + 30},${tx + 160} ${ty + 30}"/>`;
  }
  for (const [name, columns] of Object.entries(tables)) {
    const [x, y] = positions[name];
    const chosen = physical
      ? columns
      : columns.filter(
          (c) =>
            c.pk ||
            c.fk ||
            ["name", "title", "status", "value", "expires_at"].includes(c.name),
        );
    svg += `<rect class="box" x="${x}" y="${y}" width="330" height="${58 + chosen.length * 22}" rx="12"/><text class="name" x="${x + 16}" y="${y + 31}">${name}</text>`;
    chosen.forEach(
      (c, i) =>
        (svg += `<text class="field" x="${x + 16}" y="${y + 61 + i * 22}">${esc((c.pk ? "PK " : "") + (c.fk ? "FK " : "") + c.name + (physical ? " : " + c.type : ""))}</text>`),
    );
  }
  svg += "</svg>";
  await writeFile(
    new URL(
      `../docs/diagrams/${physical ? "physical" : "logical"}.svg`,
      import.meta.url,
    ),
    svg,
  );
}
console.log(
  JSON.stringify({
    event: "database_models_generated",
    tables: Object.keys(tables).length,
    columns: rows.length,
  }),
);
