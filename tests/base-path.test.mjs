// BASE_PATH / subpath hosting checks: root build (site/) and the apparel subpath build (site-apparel/).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { normalizeBasePath } from "../src/lib/paths.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const APPAREL_ORIGIN = "https://apparel.anoutsideronthehorizon.com";
const SUB = "/digitals/browsertools";

const ROUTES = [
  "/", "/merge-pdf/", "/compress-pdf/", "/split-pdf/", "/pdf-to-jpg/", "/image-resizer/",
  "/image-converter/", "/csv-json/", "/mortgage-calculator/", "/compound-interest-calculator/",
  "/percentage-calculator/", "/pro/", "/privacy/", "/terms/",
];
const FUNNEL = [
  `${APPAREL_ORIGIN}/digitals/promptshelf/`,
  `${APPAREL_ORIGIN}/digitals`,
  `${APPAREL_ORIGIN}/`,
  "https://anoutsideronthehorizon.com/",
  "https://about.anoutsideronthehorizon.com/",
];
const REVIEWED_COPY = ["Reserved slot — no ads are shown.", "license service"];

function build(env) {
  execFileSync("node", ["scripts/build.mjs"], {
    cwd: ROOT,
    env: { ...process.env, SITE_URL: "", BASE_PATH: "", OUT_DIR: "", ...env },
    stdio: "pipe",
  });
}

async function walk(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const htmlFile = (dir, route) =>
  route === "/404.html" ? path.join(dir, "404.html") : route === "/" ? path.join(dir, "index.html") : path.join(dir, route.replace(/^\/|\/$/g, ""), "index.html");

async function checkBuild({ dir, base, origin }) {
  const abs = (route) => origin + base + route;
  // Every local reference must start with the base path and resolve to a real file in the output.
  const resolveRef = async (ref) => {
    const clean = ref.split("#")[0].split("?")[0];
    if (base) assert.ok(clean === base + "/" || clean.startsWith(base + "/"), `root-relative leak "${ref}" (expected prefix ${base}/)`);
    const rel = clean.slice(base.length);
    const target = rel === "/" || rel === "" ? path.join(dir, "index.html") : rel.endsWith("/") ? path.join(dir, rel.slice(1), "index.html") : path.join(dir, rel.slice(1));
    await assert.doesNotReject(() => fs.stat(target), `broken local link "${ref}"`);
  };

  for (const route of [...ROUTES, "/404.html"]) {
    const html = await fs.readFile(htmlFile(dir, route), "utf8");
    if (route !== "/404.html") {
      assert.ok(html.includes(`<link rel="canonical" href="${abs(route)}" />`), `canonical wrong on ${route}`);
      assert.ok(html.includes(`<meta property="og:url" content="${abs(route)}" />`), `og:url wrong on ${route}`);
    }
    assert.ok(html.includes(`<meta property="og:image" content="${abs("/assets/og-image.svg")}" />`), `og:image wrong on ${route}`);
    for (const f of FUNNEL) assert.ok(html.includes(`href="${f}"`), `funnel link ${f} missing on ${route}`);
    const refs = [...html.matchAll(/(?:src|href)="(\/[^"#?]*(?:[#?][^\"]*)?)"/g)].map((m) => m[1]);
    assert.ok(refs.length > 5, `too few local refs on ${route}`);
    for (const ref of refs) await resolveRef(ref);
  }

  // sitemap + robots
  const sitemap = await fs.readFile(path.join(dir, "sitemap.xml"), "utf8");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs, ROUTES.map(abs));
  const robots = await fs.readFile(path.join(dir, "robots.txt"), "utf8");
  assert.ok(robots.includes(`Sitemap: ${abs("/sitemap.xml")}`));

  // JS bundles: pdf.js worker path and runtime /pro/ links carry the base path; no root leaks.
  const jsFiles = (await walk(path.join(dir, "assets"))).filter((f) => /\.m?js$/.test(f) && !f.endsWith("pdf.worker.min.mjs"));
  let workerHits = 0;
  for (const f of jsFiles) {
    const js = await fs.readFile(f, "utf8");
    if (js.includes(`"/assets/pdf.worker.min.mjs"`)) workerHits++;
    if (base) {
      assert.ok(!/href="\/pro\//.test(js), `root /pro/ leak in ${path.relative(dir, f)}`);
    }
  }
  assert.equal(workerHits, 2, "compress-pdf and pdf-to-jpg must point the pdf.js worker at the base-prefixed path");
  const allJs = (await Promise.all(jsFiles.map((f) => fs.readFile(f, "utf8")))).join("\n");
  assert.ok(/\/pro\//.test(allJs), "runtime Pro upsell link missing");
  if (base) assert.ok(allJs.includes(`"${base}"`), "base path constant missing from bundles");

  // reviewed copy intact
  const all = (await Promise.all((await walk(dir)).filter((f) => f.endsWith(".html")).map((f) => fs.readFile(f, "utf8")))).join("\n");
  assert.ok(all.includes(REVIEWED_COPY[0]));
  assert.ok(all.includes(REVIEWED_COPY[1]));
  assert.ok(!/license Worker/.test(all));
  assert.ok(!/hidden automatically with Pro/.test(all));
  assert.ok(!/Remove (every ad slot|ads)/i.test(all));
}

test("normalizeBasePath accepts subpaths and rejects junk", () => {
  assert.equal(normalizeBasePath(""), "");
  assert.equal(normalizeBasePath("/"), "");
  assert.equal(normalizeBasePath("digitals/browsertools/"), "/digitals/browsertools");
  assert.equal(normalizeBasePath("/digitals/browsertools"), "/digitals/browsertools");
  for (const bad of ["/../x", "/a b", "/a//b", "https://x.com/a"]) assert.throws(() => normalizeBasePath(bad), undefined, bad);
});

test("root build (BASE_PATH empty) keeps root-relative links and default canonicals", async () => {
  build({});
  await checkBuild({ dir: path.join(ROOT, "site"), base: "", origin: "https://browsertools.anoutsideronthehorizon.com" });
});

test("subpath build BASE_PATH=/digitals/browsertools SITE_URL=apparel origin: zero root leaks, valid canonical/sitemap", async () => {
  const dir = path.join(ROOT, "site-apparel");
  build({ BASE_PATH: SUB, SITE_URL: APPAREL_ORIGIN, OUT_DIR: "site-apparel" });
  await checkBuild({ dir, base: SUB, origin: APPAREL_ORIGIN });
  // No absolute URL may point at the old BrowserTools subdomain.
  for (const f of await walk(dir)) {
    if (/\.(html|xml|txt)$/.test(f)) assert.ok(!(await fs.readFile(f, "utf8")).includes("browsertools.anoutsideronthehorizon.com"), f);
  }
  // Rebuild is deterministic and the root build is untouched by subpath builds.
  const before = await fs.readFile(path.join(dir, "index.html"), "utf8");
  build({ BASE_PATH: SUB, SITE_URL: APPAREL_ORIGIN, OUT_DIR: "site-apparel" });
  assert.equal(await fs.readFile(path.join(dir, "index.html"), "utf8"), before);
  build({});
  await checkBuild({ dir: path.join(ROOT, "site"), base: "", origin: "https://browsertools.anoutsideronthehorizon.com" });
});
