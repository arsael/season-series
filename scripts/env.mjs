import { readFile } from "node:fs/promises";
export async function loadEnv() {
  try {
    for (const line of (
      await readFile(new URL("../.env", import.meta.url), "utf8")
    ).split("\n")) {
      const match = line.match(/^([A-Z_]+)=(.*)$/);
      if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
