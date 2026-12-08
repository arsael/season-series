import { build } from "esbuild";
import { cp, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const output = new URL("../dist/onreza/", import.meta.url);
await mkdir(output, { recursive: true });
await cp(
  new URL("../dist/client/", import.meta.url),
  new URL("client/", output),
  {
    recursive: true,
    filter: (path) => !path.endsWith(".map"),
  },
);
await build({
  entryPoints: [
    fileURLToPath(new URL("../server/onreza.mjs", import.meta.url)),
  ],
  outfile: fileURLToPath(new URL("index.mjs", output)),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  minify: true,
  external: ["pg-native"],
  banner: {
    js: "import {createRequire as __createRequire} from 'node:module';const require=__createRequire(import.meta.url);",
  },
});
await writeFile(
  new URL("package.json", output),
  JSON.stringify({
    name: "season-production",
    version: "1.0.0",
    private: true,
    type: "module",
    scripts: { start: "node index.mjs" },
    engines: { node: ">=22" },
  }),
);
await writeFile(
  new URL("onreza.toml", output),
  `[project]
id = "01a255c7-f047-738b-855e-e09358c780eb"
name = "SEASON"
workspace = "arsael-ovvl"
[build]
output_directory = "."
[deploy]
compute = "process"
entry = "index.mjs"
health_check_path = "/api/health"
`,
);
await mkdir(new URL(".onreza/", output), { recursive: true });
await writeFile(
  new URL(".onreza/manifest.json", output),
  JSON.stringify({
    version: 2,
    layers: [
      {
        name: "app",
        target: "COMPUTE",
        directory: ".",
        entry: "index.mjs",
        runtime: {
          network: {
            schemaVersion: "COMPUTE_NETWORK_V1",
            exposure: "PUBLIC",
            ports: [
              {
                name: "http",
                protocol: "http",
                port: 3000,
                binding: "primary",
              },
            ],
            readiness: { protocol: "tcp", port: "http" },
            allowFrom: [],
          },
        },
      },
    ],
    routes: [{ pattern: "^/.*$", layer: "app", priority: 0 }],
  }),
);
console.log(JSON.stringify({ event: "onreza_built", output: "dist/onreza" }));
