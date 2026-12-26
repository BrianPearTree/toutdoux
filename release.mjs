import { mkdir, copyFile, writeFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
await mkdir("docs", { recursive: true });
const hash = createHash("sha256");
for (const name of [
  "index.html",
  "style.css",
  "gaston.svg",
  "app.js",
  "manifest.json",
  "sw.js",
])
  hash.update(await readFile(name));
const version = hash.digest("hex").slice(0, 12);
for (const name of ["index.html", "sw.js"])
  await writeFile(
    "docs/" + name,
    (await readFile(name, "utf8")).replaceAll("RELEASE", version),
  );
for (const name of ["style.css", "gaston.svg", "app.js", "manifest.json"])
  await copyFile(name, "docs/" + name);
await copyFile("docs/index.html", "docs/invitations.html");
await writeFile("docs/version.json", JSON.stringify({ version }));
await writeFile("docs/.nojekyll", "");
