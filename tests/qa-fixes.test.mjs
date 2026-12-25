import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SITE = path.join(ROOT, "site");
const REQUIRED = "If a payment is refunded (in full or in part) or disputed, your Pro license ends permanently.";
const OFFLINE = "All sales are final unless the law requires otherwise.";
const DELIVERY = "After payment you'll be taken to a page showing your <code>WC1</code> license key. Save it — you can also recover it from your Stripe receipt link or by emailing <a href=\"mailto:Wild_Canary@anoutsideronthehorizon.com\">Wild_Canary@anoutsideronthehorizon.com</a>.";

const read = (p) => fs.readFile(path.join(SITE, p), "utf8");

async function htmlFiles(dir = SITE) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith(".html") || e.name.endsWith(".js")) out.push(p);
  }
  return out;
}

async function snapshot() {
  const map = {};
  for (const f of await htmlFiles()) map[path.relative(SITE, f)] = await fs.readFile(f, "utf8");
  for (const f of ["sitemap.xml", "robots.txt", "_headers"]) map[f] = await read(f);
  return map;
}

function build(env = {}) {
  execFileSync("node", ["scripts/build.mjs"], { cwd: ROOT, env: { ...process.env, SITE_URL: "", ...env }, stdio: "pipe" });
}

test("#10 refund/dispute notice appears in /terms/ and directly under the /pro/ buy button", async () => {
  const terms = await read("terms/index.html");
  assert.ok(terms.includes('id="refunds"'));
  assert.ok(terms.includes("Refunds &amp; disputes"));
  assert.ok(terms.includes(REQUIRED));
  assert.ok(terms.includes(OFFLINE));

  const pro = await read("pro/index.html");
  const btn = pro.indexOf('id="pro-checkout-link"');
  const note = pro.indexOf('class="refund-note"');
  assert.ok(btn > 0 && note > btn, "refund note must come after the buy button");
  const between = pro.slice(btn, note);
  assert.ok(!between.includes("<section") && between.split("</div>").length <= 3);
  const noteHtml = pro.slice(note, pro.indexOf("</p>", note));
  assert.ok(noteHtml.includes(REQUIRED));
  assert.ok(noteHtml.includes(OFFLINE));
});

test("#11 /pro/ delivery copy describes the post-payment license page and recovery options", async () => {
  const pro = await read("pro/index.html");
  assert.ok(pro.includes(DELIVERY));
  assert.ok(!pro.includes("immediately issue your"));
});

test("#12 no page promises ad removal; Pro copy leads with unlimited batch processing", async () => {
  for (const f of await htmlFiles()) {
    const s = await fs.readFile(f, "utf8");
    assert.doesNotMatch(s, /remove (all |every )?ads?\b/i, `ad-removal promise in ${path.relative(SITE, f)}`);
    assert.doesNotMatch(s, /zero ads|all ads are hidden/i, `ad-removal promise in ${path.relative(SITE, f)}`);
  }
  const pro = await read("pro/index.html");
  assert.match(pro, /<p>Unlock unlimited batch processing/);
  assert.ok(pro.includes("hides optional ad slots (when enabled)"));
});

test("#13 /privacy/ discloses Stripe payment + license service verification while keeping files local", async () => {
  const p = await read("privacy/index.html");
  assert.match(p, /Stripe.*hosts the checkout page and processes your payment/);
  assert.match(p, /email address and billing address/);
  assert.match(p, /checks your checkout with Stripe/);
  assert.match(p, /<code>WC1<\/code> license key/);
  assert.match(p, /never uploaded to Wild Canary, LLC or anyone else/);
});

test("#14 SITE_URL override applies to canonical/OG/sitemap/robots, default stays, rebuild is deterministic", async () => {
  build();
  const def1 = await snapshot();
  build();
  const def2 = await snapshot();
  assert.deepEqual(def2, def1, "default rebuild is not deterministic");
  assert.ok(def1["index.html"].includes('rel="canonical" href="https://browsertools.anoutsideronthehorizon.com/"'));
  assert.ok(def1["sitemap.xml"].includes("<loc>https://browsertools.anoutsideronthehorizon.com/merge-pdf/</loc>"));

  try {
    build({ SITE_URL: "https://browsertools.pages.dev/" });
    const o1 = await snapshot();
    build({ SITE_URL: "https://browsertools.pages.dev/" });
    const o2 = await snapshot();
    assert.deepEqual(o2, o1, "override rebuild is not deterministic");
    for (const [name, html] of Object.entries(o1)) {
      if (!name.endsWith(".html") && name !== "sitemap.xml" && name !== "robots.txt") continue;
      assert.ok(!html.includes("browsertools.anoutsideronthehorizon.com"), `default URL leaked into ${name}`);
    }
    assert.ok(o1["merge-pdf/index.html"].includes('rel="canonical" href="https://browsertools.pages.dev/merge-pdf/"'));
    assert.ok(o1["merge-pdf/index.html"].includes('property="og:url" content="https://browsertools.pages.dev/merge-pdf/"'));
    assert.ok(o1["sitemap.xml"].includes("<loc>https://browsertools.pages.dev/</loc>"));
    assert.ok(o1["robots.txt"].includes("Sitemap: https://browsertools.pages.dev/sitemap.xml"));

    assert.throws(() => build({ SITE_URL: "not a url" }));
    assert.throws(() => build({ SITE_URL: "https://example.com/sub/path" }));
  } finally {
    build();
  }
  assert.deepEqual(await snapshot(), def1, "default output changed after override builds");
});
