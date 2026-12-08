import { mkdir, writeFile, readFile } from "node:fs/promises";
const selections = [
  [
    "tt11280740",
    "Разделение",
    "severance",
    "Офисный сотрудник соглашается разделить воспоминания о работе и личной жизни. Странные события заставляют его искать ответ на вопрос: кем он становится по ту сторону лифта?",
    18,
    true,
  ],
  [
    "tt5753856",
    "Тьма",
    "dark",
    "Исчезновение ребёнка связывает четыре семьи маленького немецкого города. Поиски постепенно раскрывают историю, в которой прошлое и будущее оказываются ближе, чем кажется.",
    18,
    false,
  ],
  [
    "tt7660850",
    "Наследники",
    "succession",
    "Влиятельная семья решает, кто получит контроль над медиаимперией. Каждое обещание превращается в сделку, а близкие отношения — в борьбу за власть.",
    18,
    false,
  ],
  [
    "tt14452776",
    "Медведь",
    "the-bear",
    "Молодой шеф возвращается в Чикаго, чтобы управлять семейной закусочной. Вместе с командой ему предстоит изменить кухню и научиться слышать друг друга.",
    18,
    false,
  ],
  [
    "tt11126994",
    "Аркейн",
    "arcane",
    "Две сестры оказываются по разные стороны конфликта между богатым городом и его подземным соседом. Технологии, политика и личные решения меняют судьбы обоих миров.",
    16,
    false,
  ],
  [
    "tt9253284",
    "Андор",
    "andor",
    "Обычный человек постепенно становится участником сопротивления. История о цене выбора, доверии и маленьких поступках, из которых складывается большое восстание.",
    16,
    false,
  ],
  [
    "tt3581920",
    "Одни из нас",
    "the-last-of-us",
    "Контрабандист сопровождает подростка через изменившуюся Америку. Дорога сталкивает их с чужими правилами и превращает вынужденное партнёрство в близость.",
    18,
    false,
  ],
  [
    "tt7366338",
    "Чернобыль",
    "chernobyl",
    "После аварии на атомной станции учёные, инженеры и спасатели пытаются остановить катастрофу. В центре истории — ответственность, человеческая смелость и цена сокрытия правды.",
    18,
    false,
  ],
  [
    "tt3230854",
    "Пространство",
    "the-expanse",
    "В освоенной Солнечной системе исчезновение женщины запускает расследование. Экипаж корабля оказывается между политическими интересами Земли, Марса и жителей пояса астероидов.",
    16,
    false,
  ],
  [
    "tt2356777",
    "Настоящий детектив",
    "true-detective",
    "Антология криминальных расследований, в которых улики переплетаются с личными историями детективов. Каждый сезон предлагает новое дело и собственную атмосферу.",
    18,
    false,
  ],
  [
    "tt5875444",
    "Медленные лошади",
    "slow-horses",
    "Сотрудники британской разведки, отправленные в отдел для провинившихся, неожиданно получают шанс вернуться в игру. Их методы столь же своеобразны, как и руководитель.",
    18,
    false,
  ],
  [
    "tt13406094",
    "Белый лотос",
    "the-white-lotus",
    "Гости роскошного курорта приезжают за идеальным отдыхом. За несколько дней привилегии, недоговорённости и личные конфликты нарушают безмятежную картинку.",
    18,
    false,
  ],
  [
    "tt4574334",
    "Очень странные дела",
    "stranger-things",
    "В американском городке пропадает мальчик. Друзья начинают поиски и встречают девочку с необычными способностями, секретную лабораторию и мир по ту сторону привычной реальности.",
    16,
    false,
  ],
  [
    "tt2788316",
    "Сёгун",
    "shogun",
    "Английский мореплаватель оказывается в Японии на пороге большой войны. Встреча с местным правителем и переводчицей втягивает его в сложную борьбу за власть.",
    18,
    false,
  ],
  [
    "tt12637874",
    "Фоллаут",
    "fallout",
    "Жительница подземного убежища впервые выходит на поверхность после ядерной войны. Мир пустоши заставляет её пересмотреть всё, чему учили дома.",
    18,
    false,
  ],
  [
    "tt14688458",
    "Укрытие",
    "silo",
    "Люди живут в гигантском подземном сооружении и не знают, что случилось с внешним миром. Инженер начинает расследование, способное изменить привычный порядок.",
    16,
    false,
  ],
  [
    "tt10986410",
    "Тед Лассо",
    "ted-lasso",
    "Американский тренер приезжает руководить английским футбольным клубом. Ему недостаёт знания правил, но хватает любопытства и желания помочь людям стать командой.",
    16,
    false,
  ],
  [
    "tt2085059",
    "Чёрное зеркало",
    "black-mirror",
    "Независимые истории исследуют отношения человека и технологий. Знакомые желания и привычки получают неожиданное продолжение в мирах, которые кажутся почти сегодняшними.",
    18,
    false,
  ],
];
const genreMap = {
  Drama: "Драма",
  Thriller: "Триллер",
  Mystery: "Детектив",
  Comedy: "Комедия",
  Crime: "Криминал",
  ScienceFiction: "Фантастика",
  "Science-Fiction": "Фантастика",
  Fantasy: "Фэнтези",
  Adventure: "Приключения",
  Action: "Экшен",
  Horror: "Ужасы",
  Romance: "Романтика",
  War: "Военный",
  History: "Исторический",
  Sports: "Спорт",
  Family: "Семейный",
  Supernatural: "Мистика",
  Espionage: "Шпионский",
};
const catalog = [];
const origin = process.env.TVMAZE_ORIGIN || "https://api.tvmaze.com";
await mkdir(new URL("../.local", import.meta.url), { recursive: true });
let cached = [];
try {
  cached = JSON.parse(
    await readFile(
      new URL("../.local/catalog-partial.json", import.meta.url),
      "utf8",
    ),
  );
} catch {}
async function getJson(url) {
  let last;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      last = error;
      await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
    }
  }
  throw last;
}
for (const [imdb, title, slug, summary, age, featured] of selections) {
  const found = cached.find((s) => s.slug === slug);
  if (found) {
    catalog.push(found);
    continue;
  }
  const show = await getJson(`${origin}/lookup/shows?imdb=${imdb}`);
  const episodes = (await getJson(`${origin}/shows/${show.id}/episodes`))
    .filter(
      (e) => e.number && e.season && e.airdate && e.airdate <= "2026-12-07",
    )
    .map((e) => ({
      season: e.season,
      number: e.number,
      name: e.name,
      airdate: e.airdate,
      runtime: e.runtime || show.averageRuntime || show.runtime || 45,
    }));
  const entry = {
    id: show.id,
    title,
    slug,
    summary,
    original_title: show.name,
    year: Number(show.premiered.slice(0, 4)),
    status:
      show.status === "Ended"
        ? "ended"
        : show.status === "In Development"
          ? "upcoming"
          : "running",
    country:
      show.network?.country?.name ||
      show.webChannel?.country?.name ||
      "International",
    runtime: show.averageRuntime || show.runtime || 45,
    age_limit: age,
    rating: show.rating?.average || null,
    image_url: show.image?.original,
    source_url: show.url,
    featured,
    genres: show.genres.map((g) => genreMap[g] || g),
    aliases: [show.name, title, slug.replaceAll("-", " ")],
    episodes,
  };
  if (!entry.image_url || !episodes.length)
    throw Error(`Missing catalog data for ${title}`);
  catalog.push(entry);
  cached.push(entry);
  await writeFile(
    new URL("../.local/catalog-partial.json", import.meta.url),
    JSON.stringify(cached),
  );
  console.log(
    JSON.stringify({
      title,
      id: show.id,
      episodes: episodes.length,
      source: show.url,
    }),
  );
  await new Promise((resolve) => setTimeout(resolve, 300));
}
await mkdir(new URL("../data", import.meta.url), { recursive: true });
await writeFile(
  new URL("../data/catalog.json", import.meta.url),
  JSON.stringify(
    {
      retrieved_at: new Date().toISOString(),
      source: "TVmaze API — https://www.tvmaze.com/api",
      license:
        "Metadata: CC BY-SA. Images belong to their respective owners; displayed from TVmaze CDN with source links.",
      shows: catalog,
    },
    null,
    2,
  ),
);
console.log(`Saved ${catalog.length} shows.`);
