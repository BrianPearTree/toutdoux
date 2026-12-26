import { build } from "esbuild";
import { readFile, writeFile, rename } from "node:fs/promises";
import { createHash } from "node:crypto";
await build({
  entryPoints: ["preview/ui.js"],
  bundle: true,
  minify: true,
  outfile: "preview/app.js",
});
const hash = createHash("sha256");
for (const file of ["app.js", "style.css", "index.html", "gaston.svg"])
  hash.update(await readFile("preview/" + file));
const version = hash.digest("hex").slice(0, 12);
await writeFile("preview/version.tmp", JSON.stringify({ version }));
await rename("preview/version.tmp", "preview/version.json");
