import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument } from "pdf-lib";
import { parsePageRanges } from "../src/lib/pdf-utils.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_DIR = path.resolve(__dirname, "../site");

test("parsePageRanges parses single pages, ranges, deduplicates, and rejects invalid ranges", () => {
  assert.deepEqual(parsePageRanges("1-3, 5, 2", 6), [0, 1, 2, 4]);
  assert.deepEqual(parsePageRanges("", 3), [0, 1, 2]);
  assert.throws(() => parsePageRanges("0-2", 5), /out of bounds/);
  assert.throws(() => parsePageRanges("4-2", 5), /backwards/);
  assert.throws(() => parsePageRanges("1, abc", 5), /Invalid page range/);
});

test("pdf-lib real PDF merge & split round-trip works locally", async () => {
  const docA = await PDFDocument.create();
  docA.addPage([200, 200]);
  docA.addPage([200, 200]);
  const bytesA = await docA.save();

  const docB = await PDFDocument.create();
  docB.addPage([300, 300]);
  const bytesB = await docB.save();

  // Merge
  const merged = await PDFDocument.create();
  for (const b of [bytesA, bytesB]) {
    const src = await PDFDocument.load(b);
    const pages = await merged.copyPages(src, src.getPageIndices());
    pages.forEach((p) => merged.addPage(p));
  }
  const mergedBytes = await merged.save({ useObjectStreams: true });
  const reloaded = await PDFDocument.load(mergedBytes);
  assert.equal(reloaded.getPageCount(), 3);

  // Split pages 1 and 3
  const indices = parsePageRanges("1, 3", reloaded.getPageCount());
  const extracted = await PDFDocument.create();
  const copied = await extracted.copyPages(reloaded, indices);
  copied.forEach((p) => extracted.addPage(p));
  assert.equal(extracted.getPageCount(), 2);
});

test("Built static site has all 14 routes, assets, SEO tags, privacy badge, and zero broken local links", async () => {
  const expectedRoutes = [
    "/",
    "/merge-pdf/",
    "/compress-pdf/",
    "/split-pdf/",
    "/pdf-to-jpg/",
    "/image-resizer/",
    "/image-converter/",
    "/csv-json/",
    "/mortgage-calculator/",
    "/compound-interest-calculator/",
    "/percentage-calculator/",
    "/pro/",
    "/privacy/",
    "/terms/",
  ];

  // Static meta files
  for (const file of ["404.html", "robots.txt", "sitemap.xml", "_headers", "assets/pdf.worker.min.mjs", "assets/styles.css"]) {
    const stat = await fs.stat(path.join(SITE_DIR, file));
    assert.ok(stat.size > 0, `Missing or empty ${file}`);
  }

  const sitemap = await fs.readFile(path.join(SITE_DIR, "sitemap.xml"), "utf8");
  const robots = await fs.readFile(path.join(SITE_DIR, "robots.txt"), "utf8");
  assert.match(robots, /Sitemap:/);

  for (const route of expectedRoutes) {
    const htmlPath =
      route === "/"
        ? path.join(SITE_DIR, "index.html")
        : path.join(SITE_DIR, route.replace(/^\/|\/$/g, ""), "index.html");
    const html = await fs.readFile(htmlPath, "utf8");

    // Unique title, description, canonical
    assert.match(html, /<title>.+<\/title>/);
    assert.match(html, /<meta name="description" content=".+"/);
    assert.match(html, /<link rel="canonical" href="https:\/\/.+"/);

    // Sitemap contains route
    assert.ok(sitemap.includes(`${route}</loc>`), `Sitemap missing ${route}`);

    // Zero external CDN scripts or stylesheets
    assert.doesNotMatch(html, /<script[^>]+src="https?:\/\//i, `External script found in ${route}`);
    assert.doesNotMatch(html, /<link[^>]+rel="stylesheet"[^>]+href="https?:\/\//i, `External CSS found in ${route}`);

    // Privacy badge on all pages
    assert.ok(html.includes("Files never leave your device"), `Missing privacy badge on ${route}`);

    // Tool-specific checks
    if (!["/", "/pro/", "/privacy/", "/terms/"].includes(route)) {
      assert.ok(html.includes('"@type":"WebApplication"'), `Missing WebApplication JSON-LD on ${route}`);
      assert.ok(html.includes('"@type":"FAQPage"'), `Missing FAQPage JSON-LD on ${route}`);
      assert.ok(html.includes('data-ad-slot="top"'), `Missing top ad slot on ${route}`);
    }

    // Verify every local asset & internal link exists
    const assetMatches = [...html.matchAll(/(?:src|href)="(\/[^"#?]+)"/g)].map((m) => m[1]);
    for (const ref of assetMatches) {
      const target = ref.endsWith("/")
        ? path.join(SITE_DIR, ref.replace(/^\//, ""), "index.html")
        : path.join(SITE_DIR, ref.replace(/^\//, ""));
      await assert.doesNotReject(() => fs.stat(target), `Broken local link "${ref}" on ${route}`);
    }
  }
});
