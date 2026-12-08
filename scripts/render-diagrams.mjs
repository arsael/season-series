import { writeFile, mkdir } from "node:fs/promises";
await mkdir(new URL("../docs/diagrams/", import.meta.url), { recursive: true });
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
function start(title, width = 1520, height = 750) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img"><title>${title}</title><defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#93a9c5"/></marker></defs><rect width="100%" height="100%" fill="#111217"/><style>text{font-family:Arial,sans-serif;fill:#edf0f7}.title{font-size:30px;font-weight:bold}.label{font-size:20px;font-weight:bold}.body{font-size:17px;fill:#c4cbd8}.edge{fill:none;stroke:#93a9c5;stroke-width:2;marker-end:url(#arrow)}.box{fill:#20232d;stroke:#465674;stroke-width:1.5}</style><text x="35" y="52" class="title">${title}</text>`;
}
function box(x, y, w, h, title, lines) {
  return `<rect class="box" x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/><text class="label" x="${x + 20}" y="${y + 38}">${esc(title)}</text>${lines.map((s, i) => `<text class="body" x="${x + 20}" y="${y + 74 + i * 27}">${esc(s)}</text>`).join("")}`;
}
let a = start("SEASON · архитектура публикации", 1520, 690);
const modules = [
  ["Браузер", ["React / JavaScript", "Cookie HttpOnly", "Поиск и коллекция"]],
  ["Sites", ["Статика и постеры", "Same-origin /api", "Проверка Origin"]],
  [
    "Cloudflare Worker",
    ["Node.js compatibility", "Express API", "Сессия / транзакция"],
  ],
  [
    "Hyperdrive",
    ["Пул PostgreSQL", "Кэш SQL отключён", "Ограничение соединений"],
  ],
  [
    "Supabase",
    ["PostgreSQL 17", "season_runtime / RLS", "CHECK / FK / triggers"],
  ],
];
modules.forEach(([t, ls], i) => {
  const x = 35 + i * 295;
  a += box(x, 130, 270, 190, t, ls);
  if (i < 4) a += `<path class="edge" d="M${x + 270} 225 H${x + 290}"/>`;
});
a += `<text class="body" x="45" y="365">HTTPS: браузер → Sites; серверный HTTPS: Sites → Express; PostgreSQL/TLS: Hyperdrive → Supabase</text>`;
a += box(35, 425, 390, 150, "TVmaze → закреплённый снимок", [
  "18 сериалов / 62 сезона / 516 эпизодов",
  "Кэш постеров с атрибуцией",
]);
a += `<path class="edge" d="M425 500 H1370 V325"/><text class="body" x="600" y="480">Отдельный импорт seed; обычный запрос сайта не вызывает TVmaze</text>`;
a += `<text class="body" x="35" y="630">Локально: браузер → Vite → Node.js/Express → pg.Pool → PostgreSQL 17 (127.0.0.1)</text></svg>`;
await writeFile(
  new URL("../docs/diagrams/architecture.svg", import.meta.url),
  a,
);
let c = start("SEASON · концептуальная модель", 1450, 820);
const boxes = [
  ["Зритель", 35, 130],
  ["Запись коллекции", 440, 130],
  ["Сериал", 845, 130],
  ["Реакция", 440, 400],
  ["Жанр", 1135, 400],
  ["Сезон", 845, 400],
  ["Эпизод", 845, 650],
  ["Сессия", 35, 400],
];
for (const [t, x, y] of boxes) c += box(x, y, 250, 100, t, []);
const edges = [
  ["M285 180 H435", "1 : N", 325, 165],
  ["M690 180 H840", "N : 1", 745, 165],
  ["M285 180 H330 V450 H435", "1 : N", 345, 430],
  ["M690 450 H760 V235 H970", "N : 1", 715, 365],
  ["M970 230 V395", "1 : N", 990, 330],
  ["M970 500 V645", "1 : N", 990, 585],
  ["M1095 180 H1260 V395", "M : N", 1280, 290],
  ["M160 230 V395", "1 : N", 60, 330],
];
for (const [d, t, x, y] of edges)
  c += `<path class="edge" d="${d}"/><text class="body" x="${x}" y="${y}">${t}</text>`;
c += "</svg>";
await writeFile(new URL("../docs/diagrams/conceptual.svg", import.meta.url), c);
console.log("Architecture and conceptual diagrams written");
