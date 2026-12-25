// Regression guard: no built output file may contain a literal un-interpolated `${` (e.g. 404.html once shipped
// href="${withBase("/")}" because the template was written with single quotes).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function walk(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

function build(env) {
  execFileSync("node", ["scripts/build.mjs"], { cwd: ROOT, env: { ...process.env, SITE_URL: "", BASE_PATH: "", OUT_DIR: "", ...env }, stdio: "pipe" });
}

async function scan(dir) {
  const files = (await walk(dir)).filter((f) => /\.(html|xml|txt|css)$/.test(f));
  const bad = [];
  for (const f of files) if ((await fs.readFile(f, "utf8")).includes("${")) bad.push(path.relative(dir, f));
  return { count: files.length, bad };
}

test("root build: no literal ${ in any built HTML/XML/TXT/CSS file, 404 links back to /", async () => {
  build({});
  const { count, bad } = await scan(path.join(ROOT, "site"));
  assert.ok(count >= 15, `expected built pages, found ${count}`);
  assert.deepEqual(bad, [], `literal \${ found in: ${bad.join(", ")}`);
  const nf = await fs.readFile(path.join(ROOT, "site/404.html"), "utf8");
  assert.ok(nf.includes('<a class="btn btn-primary" href="/">Return to All BrowserTools'), "root 404 return link");
});

test("subpath build: no literal ${ in any built file, 404 links back to /digitals/browsertools/", async () => {
  build({ BASE_PATH: "/digitals/browsertools", SITE_URL: "https://apparel.anoutsideronthehorizon.com", OUT_DIR: "site-apparel" });
  const { count, bad } = await scan(path.join(ROOT, "site-apparel"));
  assert.ok(count >= 15, `expected built pages, found ${count}`);
  assert.deepEqual(bad, [], `literal \${ found in: ${bad.join(", ")}`);
  const nf = await fs.readFile(path.join(ROOT, "site-apparel/404.html"), "utf8");
  assert.ok(nf.includes('<a class="btn btn-primary" href="/digitals/browsertools/">Return to All BrowserTools'), "subpath 404 return link");
  build({});
});
