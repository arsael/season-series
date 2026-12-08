import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
const [name, ...args] = process.argv.slice(2);
if (!name || !/^[a-z0-9-]+$/.test(name) || !args.length)
  throw Error("Usage: node scripts/run-check.mjs name [node arguments]");
await mkdir(new URL("../evidence/logs", import.meta.url), { recursive: true });
const started = new Date().toISOString();
const child = spawn(process.execPath, args, {
  env: process.env,
  stdio: ["ignore", "pipe", "pipe"],
});
let output = "";
child.stdout.on("data", (chunk) => {
  output += chunk;
  process.stdout.write(chunk);
});
child.stderr.on("data", (chunk) => {
  output += chunk;
  process.stderr.write(chunk);
});
child.on("close", async (code) => {
  const summary = {
    started_at: started,
    finished_at: new Date().toISOString(),
    command: ["node", ...args],
    exit_code: code,
  };
  await writeFile(
    new URL(`../evidence/logs/${name}.txt`, import.meta.url),
    `${JSON.stringify(summary, null, 2)}\n\n${output}`,
  );
  process.exitCode = code;
});
