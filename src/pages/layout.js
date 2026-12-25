import { SITE_CONFIG } from "../lib/config.js";
import { escapeHtml } from "../lib/format.js";
import { withBase, absoluteUrl } from "../lib/paths.js";

// Guided sales-funnel cross-links to the rest of Wild Canary (absolute URLs so they work from any host).
export const FUNNEL_LINKS = [
  ["PromptShelf", "https://apparel.anoutsideronthehorizon.com/digitals/promptshelf/"],
  ["Digitals", "https://apparel.anoutsideronthehorizon.com/digitals"],
  ["Apparel", "https://apparel.anoutsideronthehorizon.com/"],
  ["Home", "https://anoutsideronthehorizon.com/"],
  ["About", "https://about.anoutsideronthehorizon.com/"],
];

export function renderFunnelStrip() {
  const links = FUNNEL_LINKS.map(([label, href]) => `<a href="${href}">${label}</a>`).join(" ");
  return `
  <nav class="funnel-strip" aria-label="More from Wild Canary">
    <div class="container funnel-inner">
      <span class="funnel-label">More from Wild Canary:</span>
      ${links}
    </div>
  </nav>`;
}

export function renderAdSlot(slotName = "inline") {
  return `
  <aside class="ad-slot" data-ad-slot="${escapeHtml(slotName)}" aria-label="Advertisement placeholder">
    <div>
      <span class="ad-slot-label">Ad Slot · ${escapeHtml(slotName)}</span>
      <span style="margin-left:8px;">Reserved slot — no ads are shown.</span>
    </div>
    <a href="${withBase("/pro/")}">Unlock unlimited batch processing (${SITE_CONFIG.proPriceDisplay}) →</a>
  </aside>`;
}

export function renderFaqHtml(faqs = []) {
  if (!faqs || faqs.length === 0) return "";
  return `
  <div class="faq-list">
    ${faqs
      .map(
        (f) => `
      <details>
        <summary>${escapeHtml(f.q)}</summary>
        <p>${escapeHtml(f.a)}</p>
      </details>`
      )
      .join("")}
  </div>`;
}

export function renderPage({
  route,
  title,
  description,
  h1,
  lead,
  bodyHtml,
  seoHtml = "",
  faqs = [],
  scriptBundle = null,
  showPrivacyBadge = true,
  showAdSlots = true,
  isTool = false,
}) {
  const canonical = route === "/404.html" ? absoluteUrl("/404.html") : absoluteUrl(route);
  const fullTitle = route === "/" ? title : `${title} | ${SITE_CONFIG.brandName}`;

  const jsonLdBlocks = [];
  if (isTool) {
    jsonLdBlocks.push({
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: title,
      url: canonical,
      description,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any (Web Browser)",
      browserRequirements: "Requires JavaScript",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      publisher: {
        "@type": "Organization",
        name: SITE_CONFIG.companyName,
      },
    });
  } else {
    jsonLdBlocks.push({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_CONFIG.brandName,
      url: absoluteUrl("/"),
      description,
      publisher: {
        "@type": "Organization",
        name: SITE_CONFIG.companyName,
      },
    });
  }

  if (faqs && faqs.length > 0) {
    jsonLdBlocks.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: f.a,
        },
      })),
    });
  }

  const ldScripts = jsonLdBlocks
    .map((obj) => `  <script type="application/ld+json">${JSON.stringify(obj)}</script>`)
    .join("\n");

  const scripts = [
    `  <script type="module" src="${withBase("/assets/common.js")}"></script>`,
    scriptBundle ? `  <script type="module" src="${withBase(`/assets/${scriptBundle}`)}"></script>` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonical)}" />
  <link rel="icon" type="image/svg+xml" href="${withBase("/assets/favicon.svg")}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${escapeHtml(SITE_CONFIG.brandName)}" />
  <meta property="og:title" content="${escapeHtml(fullTitle)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(canonical)}" />
  <meta property="og:image" content="${escapeHtml(absoluteUrl("/assets/og-image.svg"))}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(fullTitle)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <link rel="stylesheet" href="${withBase("/assets/styles.css")}" />
${ldScripts}
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="${withBase("/")}">
        <span class="brand-mark" aria-hidden="true">BT</span>
        <span>${escapeHtml(SITE_CONFIG.brandName)}</span>
      </a>
      <button type="button" class="nav-toggle" data-nav-toggle aria-expanded="false" aria-label="Toggle navigation">☰</button>
      <nav class="nav-links" data-nav-links aria-label="Primary">
        <a href="${withBase("/#pdf-tools")}">PDF Tools</a>
        <a href="${withBase("/#image-tools")}">Image Tools</a>
        <a href="${withBase("/#data-tools")}">CSV &amp; JSON</a>
        <a href="${withBase("/#calculators")}">Calculators</a>
        <a class="nav-pro-btn" href="${withBase("/pro/")}" data-pro-cta>Unlock Pro · ${SITE_CONFIG.proPriceDisplay}</a>
      </nav>
    </div>
  </header>

  <main>
    <div class="container">
      <div class="hero">
        ${
          showPrivacyBadge
            ? `<div class="privacy-strip"><span class="privacy-dot" aria-hidden="true"></span>Files never leave your device · 100% browser-local</div>`
            : ""
        }
        <h1>${escapeHtml(h1)}</h1>
        <p>${escapeHtml(lead)}</p>
      </div>

      ${showAdSlots ? renderAdSlot("top") : ""}

      ${bodyHtml}

      ${showAdSlots ? renderAdSlot("bottom") : ""}

      ${
        seoHtml || (faqs && faqs.length > 0)
          ? `<section class="seo-section">
              ${seoHtml}
              ${faqs && faqs.length > 0 ? `<h2>Frequently Asked Questions</h2>${renderFaqHtml(faqs)}` : ""}
            </section>`
          : ""
      }
    </div>
  </main>

${renderFunnelStrip()}

  <footer class="site-footer">
    <div class="container footer-inner">
      <div>
        <strong>${escapeHtml(SITE_CONFIG.brandName)}</strong> by ${escapeHtml(SITE_CONFIG.companyName)} · 100% client-side tools ·
        Support: <a href="mailto:${escapeHtml(SITE_CONFIG.supportEmail)}">${escapeHtml(SITE_CONFIG.supportEmail)}</a>
      </div>
      <div class="footer-links">
        <a href="${withBase("/")}">All Tools</a>
        <a href="${withBase("/pro/")}">Pro (${SITE_CONFIG.proPriceDisplay})</a>
        <a href="${withBase("/privacy/")}">Privacy</a>
        <a href="${withBase("/terms/")}">Terms</a>
      </div>
    </div>
  </footer>

${scripts}
</body>
</html>
`;
}
