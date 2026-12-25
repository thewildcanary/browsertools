# BrowserTools

**Client-side PDF, image, CSV/JSON, and calculator tools in a static website.**
By Wild Canary, LLC.

Every tool runs in the browser. Files are processed locally and are not uploaded to a server. The site is plain static HTML, CSS, and JavaScript and can be hosted on any static host, including Cloudflare Pages.

## Tools

| Tool | Path |
|---|---|
| Merge PDF | `/merge-pdf/` |
| Split PDF | `/split-pdf/` |
| Compress PDF | `/compress-pdf/` |
| PDF to JPG | `/pdf-to-jpg/` |
| Image converter | `/image-converter/` |
| Image resizer | `/image-resizer/` |
| CSV ↔ JSON | `/csv-json/` |
| Percentage calculator | `/percentage-calculator/` |
| Mortgage calculator | `/mortgage-calculator/` |
| Compound interest calculator | `/compound-interest-calculator/` |

The site also includes home, Pro, privacy, terms, and 404 pages, plus `sitemap.xml` and `robots.txt`.

## Features

- **No external CDNs.** `pdf-lib`, `jszip`, and `pdfjs-dist` (including the local `pdf.worker.min.mjs`) are bundled into the built site.
- **Free limits and Pro unlock.** Free use limits PDF merging to 2 files and batch operations to 1 file. Pro is unlocked offline by a `WC1.<payload>.<signature>` Ed25519 license key verified with Web Crypto.
- **Subpath hosting.** `BASE_PATH` prefixes internal links, asset URLs, canonical/Open Graph URLs, the sitemap, and robots.txt so the site can be served under a subpath.
- **Configurable site URL.** `SITE_URL` overrides the canonical site URL at build time.

## Repository layout

```
src/client/     Browser code for each tool page
src/lib/        Shared logic: calculators, CSV/JSON, PDF utilities, license check, config, paths
src/pages/      Page layout, routes, and stylesheet
scripts/        build.mjs (esbuild bundling + static page generation)
tests/          node:test unit and build-integrity tests
wrangler.toml   Cloudflare Pages preview/deploy config
```

## Run locally

Requires Node.js 20 or later.

```bash
npm install
npm run build     # builds the static site into site/
npm test          # unit and build-integrity tests
npm run preview   # local preview with Wrangler
```

Build options:

```bash
SITE_URL=https://example.com npm run build
BASE_PATH=/tools OUT_DIR=site-subpath npm run build
```

## License

[MIT](LICENSE) © 2026 Wild Canary, LLC
