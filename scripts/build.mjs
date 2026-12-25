import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
import { SITE_CONFIG } from "../src/lib/config.js";
import { renderPage } from "../src/pages/layout.js";
import { getAllPages } from "../src/pages/routes.js";
import { normalizeBasePath, withBase, absoluteUrl } from "../src/lib/paths.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
// Output folder: site/ by default (durable name). OUT_DIR overrides it (relative to the repo root).
const SITE_DIR = path.resolve(ROOT, (process.env.OUT_DIR || "").trim() || "site");
const ASSETS_DIR = path.join(SITE_DIR, "assets");

// #14: allow SITE_URL env override at build time (e.g. SITE_URL=https://browsertools.pages.dev).
// Defaults to SITE_CONFIG.siteUrl; Confirm the final URL before deploy.
function resolveSiteUrl() {
  const raw = (process.env.SITE_URL || "").trim();
  if (!raw) return SITE_CONFIG.siteUrl;
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw new Error("SITE_URL must be an absolute URL, e.g. https://browsertools.pages.dev");
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") {
    throw new Error("SITE_URL must use http:// or https://");
  }
  if (u.pathname !== "/" || u.search || u.hash) {
    throw new Error("SITE_URL must be an origin only (no path, query, or fragment)");
  }
  return u.origin;
}

async function build() {
  SITE_CONFIG.siteUrl = resolveSiteUrl();
  SITE_CONFIG.basePath = normalizeBasePath(process.env.BASE_PATH || "");
  console.log("Using siteUrl: " + SITE_CONFIG.siteUrl + "  basePath: " + (SITE_CONFIG.basePath || "(root)"));
  // Clean and recreate site/ (durable folder name — never dist/ or build/)
  await fs.rm(SITE_DIR, { recursive: true, force: true });
  await fs.mkdir(ASSETS_DIR, { recursive: true });

  // 1. Copy CSS
  const css = await fs.readFile(path.join(ROOT, "src/pages/styles.css"), "utf8");
  await fs.writeFile(path.join(ASSETS_DIR, "styles.css"), css, "utf8");

  // 2. Write crisp local SVG favicon & OG image (zero external assets)
  const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2563eb"/><stop offset="1" stop-color="#0ea5e9"/></linearGradient></defs>
  <rect width="64" height="64" rx="14" fill="url(#g)"/>
  <text x="32" y="42" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="28" fill="#ffffff">BT</text>
</svg>`;
  await fs.writeFile(path.join(ASSETS_DIR, "favicon.svg"), faviconSvg, "utf8");

  const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f172a"/><stop offset="1" stop-color="#1e3a8a"/></linearGradient></defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="72" y="72" width="84" height="84" rx="18" fill="#2563eb"/>
  <text x="114" y="128" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="38" fill="#fff">BT</text>
  <text x="72" y="250" font-family="system-ui,sans-serif" font-weight="800" font-size="64" fill="#ffffff">BrowserTools</text>
  <text x="72" y="320" font-family="system-ui,sans-serif" font-weight="500" font-size="32" fill="#cbd5e1">100% Browser-Local PDF, Image, CSV &amp; Calculator Tools</text>
  <rect x="72" y="380" width="520" height="58" rx="29" fill="#065f46"/>
  <text x="332" y="418" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="24" fill="#ecfdf5">Files never leave your device · Wild Canary, LLC</text>
</svg>`;
  await fs.writeFile(path.join(ASSETS_DIR, "og-image.svg"), ogSvg, "utf8");

  // 3. Copy local pdfjs-dist worker (zero CDN!)
  await fs.copyFile(
    path.join(ROOT, "node_modules/pdfjs-dist/build/pdf.worker.min.mjs"),
    path.join(ASSETS_DIR, "pdf.worker.min.mjs")
  );

  // 4. Bundle client-side JS entry points with esbuild
  const entryPoints = [
    "common.js",
    "pro.js",
    "merge-pdf.js",
    "compress-pdf.js",
    "split-pdf.js",
    "pdf-to-jpg.js",
    "image-resizer.js",
    "image-converter.js",
    "csv-json.js",
    "mortgage-calculator.js",
    "compound-interest-calculator.js",
    "percentage-calculator.js",
  ].map((f) => path.join(ROOT, "src/client", f));

  await esbuild.build({
    entryPoints,
    outdir: ASSETS_DIR,
    bundle: true,
    format: "esm",
    target: ["es2022"],
    minify: true,
    splitting: true,
    chunkNames: "chunks/[name]-[hash]",
    sourcemap: false,
    define: { __BT_BASE_PATH__: JSON.stringify(SITE_CONFIG.basePath) },
  });

  // 5. Render all static HTML routes
  const pages = getAllPages();
  for (const page of pages) {
    const html = renderPage(page);
    const outPath =
      page.route === "/"
        ? path.join(SITE_DIR, "index.html")
        : path.join(SITE_DIR, page.route.replace(/^\/|\/$/g, ""), "index.html");
    await fs.mkdir(path.dirname(outPath), { recursive: true });
    await fs.writeFile(outPath, html, "utf8");
  }

  // 6. 404.html
  const notFoundHtml = renderPage({
    route: "/404.html",
    title: "Page Not Found",
    description: "The requested BrowserTools page could not be found.",
    h1: "404 — Page Not Found",
    lead: "We couldn't find that tool or route. Head back to the BrowserTools hub to pick a tool.",
    showAdSlots: false,
    showPrivacyBadge: false,
    bodyHtml: `<p><a class="btn btn-primary" href="${withBase("/")}">Return to All BrowserTools →</a></p>`,
  });
  await fs.writeFile(path.join(SITE_DIR, "404.html"), notFoundHtml, "utf8");

  // 7. robots.txt
  const robots = `User-agent: *
Allow: /

Sitemap: ${absoluteUrl("/sitemap.xml")}
`;
  await fs.writeFile(path.join(SITE_DIR, "robots.txt"), robots, "utf8");

  // 8. sitemap.xml
  const today = new Date().toISOString().slice(0, 10);
  const urls = pages
    .map((p) => {
      const priority = p.route === "/" ? "1.0" : p.isTool ? "0.9" : "0.5";
      return `  <url>
    <loc>${absoluteUrl(p.route)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${priority}</priority>
  </url>`;
    })
    .join("\n");
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
  await fs.writeFile(path.join(SITE_DIR, "sitemap.xml"), sitemap, "utf8");

  // 9. Cloudflare Pages _headers (security headers + strict CSP + long cache for assets)
  const headers = `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; worker-src 'self' blob:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'

/assets/*
  Cache-Control: public, max-age=31536000, immutable
`;
  await fs.writeFile(path.join(SITE_DIR, "_headers"), headers, "utf8");

  // Summary
  console.log(`Built ${pages.length} routes + 404, robots.txt, sitemap.xml, _headers into ${SITE_DIR}`);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
