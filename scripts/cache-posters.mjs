import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
const exec = promisify(execFile);
const catalog = JSON.parse(
  await readFile(new URL("../data/catalog.json", import.meta.url), "utf8"),
);
const base = new URL("../public/posters/", import.meta.url);
await mkdir(base, { recursive: true });
const entries = [];
for (const show of catalog.shows) {
  const variants = [
    {
      name: `${show.id}.jpg`,
      url: show.image_url.replace("/original_untouched/", "/medium_portrait/"),
    },
  ];
  if (show.slug === "severance")
    variants.push({ name: `${show.id}-hero.jpg`, url: show.image_url });
  for (const entry of variants) {
    let bytes;
    try {
      bytes = await readFile(new URL(entry.name, base));
    } catch {}
    if (!bytes || bytes.at(-2) !== 255 || bytes.at(-1) !== 217) {
      const chunks = [];
      let total = 8192;
      for (let offset = 0; offset < total; offset += 8192) {
        const headers = new URL("../../.local/poster-range.headers", base);
        const { stdout } = await exec(
          "curl",
          [
            "--fail",
            "--silent",
            "--show-error",
            "--retry",
            "2",
            "--connect-timeout",
            "5",
            "--max-time",
            "12",
            "--range",
            `${offset}-${offset + 8191}`,
            "--dump-header",
            fileURLToPath(headers),
            entry.url,
          ],
          { encoding: "buffer", maxBuffer: 3000000 },
        );
        const info = await readFile(headers, "utf8");
        const range = info.match(/content-range: bytes \d+-\d+\/(\d+)/i);
        if (range) total = Number(range[1]);
        else if (offset === 0) total = stdout.length;
        else throw Error("Range response changed");
        chunks.push(stdout);
      }
      bytes = Buffer.concat(chunks);
      if (bytes.length !== total) throw Error("Incomplete poster");
    }
    if (bytes[0] !== 255 || bytes[1] !== 216 || bytes.length > 3000000)
      throw Error("Unexpected image format or size");
    await writeFile(new URL(entry.name, base), bytes);
    entries.push({
      ...entry,
      show: show.source_url,
      bytes: bytes.length,
      sha256: createHash("sha256").update(bytes).digest("hex"),
    });
  }
}
await writeFile(
  new URL("manifest.json", base),
  JSON.stringify(
    {
      retrieved_at: new Date().toISOString(),
      source: "https://www.tvmaze.com/api",
      license:
        "TVmaze data: CC BY-SA 4.0; images retain the rights of their respective owners. Cache permitted by TVmaze API documentation.",
      entries,
    },
    null,
    2,
  ),
);
console.log(
  JSON.stringify({
    event: "poster_cache_ready",
    files: entries.length,
    bytes: entries.reduce((n, e) => n + e.bytes, 0),
  }),
);
