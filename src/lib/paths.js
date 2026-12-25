// BASE_PATH support: lets BrowserTools be hosted at the domain root ("") or under a subpath
// such as "/digitals/browsertools" on apparel.anoutsideronthehorizon.com.
// Set at build time via the BASE_PATH env var (scripts/build.mjs stores it in SITE_CONFIG.basePath).
import { SITE_CONFIG } from "./config.js";

// Client bundles get the base path baked in by esbuild `define` (__BT_BASE_PATH__).
const CLIENT_BASE = typeof __BT_BASE_PATH__ !== "undefined" ? __BT_BASE_PATH__ : null;

export function normalizeBasePath(raw) {
  let b = String(raw ?? "").trim();
  if (!b || b === "/") return "";
  if (!b.startsWith("/")) b = "/" + b;
  b = b.replace(/\/+$/, "");
  if (!/^(\/[A-Za-z0-9._~-]+)+$/.test(b) || b.split("/").some((seg) => seg === "." || seg === "..")) {
    throw new Error(`BASE_PATH must look like /digitals/browsertools (got "${raw}")`);
  }
  return b;
}

export function basePath() {
  return CLIENT_BASE !== null ? CLIENT_BASE : SITE_CONFIG.basePath || "";
}

// Prefix a root-relative site path ("/merge-pdf/", "/assets/x.js", "/#pdf-tools") with the base path.
export function withBase(p) {
  const base = basePath();
  if (!base) return p;
  if (p === "/") return base + "/";
  return base + p;
}

// Absolute public URL for a site route (canonical, OG, sitemap).
export function absoluteUrl(route) {
  return SITE_CONFIG.siteUrl + withBase(route);
}
