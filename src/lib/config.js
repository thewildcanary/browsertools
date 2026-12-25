// BrowserTools central configuration
// Launch-time values: Pro checkout link and license public key.

export const SITE_CONFIG = {
  brandName: "BrowserTools",
  tagline: "Fast, Private Browser Tools & Calculators",
  companyName: "Wild Canary, LLC",
  supportEmail: "Wild_Canary@anoutsideronthehorizon.com",
  // DEFAULT site URL used for canonical, Open Graph, sitemap, and robots URLs.
  // Before deploy, confirm the custom subdomain, or build with
  // SITE_URL=https://browsertools.pages.dev (or the confirmed domain) to override it.
  // The override is applied at build time in scripts/build.mjs.
  siteUrl: "https://browsertools.anoutsideronthehorizon.com",
  // Subpath the site is served under ("" = domain root). Overridden at build time with BASE_PATH.
  basePath: "",
  proPriceDisplay: "$19",
  proBillingLabel: "One-time payment · Lifetime Pro",
  productId: "browsertools",
  // LAUNCH_CONFIG: Wire to live Wild Canary Stripe Payment Link ($19 one-time)
  PRO_CHECKOUT_URL: "https://buy.stripe.com/00w3co8I6fOpdn2bXPdAk0g",
  // LAUNCH_CONFIG: Replace with Ed25519 raw 32-byte public key (base64url) from wc-stripe-license Worker
  LICENSE_PUBLIC_KEY_B64URL: "JH1Ewq7wTe36DHLjGW-DLugTQLP_MoretTDA1hqRPEo",
  // Local storage key for persisted Pro license
  licenseStorageKey: "wc_browsertools_license_v1",
  freeLimits: {
    mergePdfMaxFiles: 2,
    batchMaxFiles: 1,
  },
};
