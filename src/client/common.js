import { SITE_CONFIG } from "../lib/config.js";
import { getStoredLicenseState } from "../lib/license.js";
import { withBase } from "../lib/paths.js";

let proState = { active: false, payload: null, key: null };

export function applyProUi(state) {
  proState = state;
  const isPro = Boolean(state?.active);
  document.documentElement.dataset.pro = isPro ? "true" : "false";

  // Hide all ad slots when Pro is active
  document.querySelectorAll("[data-ad-slot]").forEach((el) => {
    el.hidden = isPro;
  });

  // Update header Pro badge/CTA
  document.querySelectorAll("[data-pro-cta]").forEach((el) => {
    if (isPro) {
      el.textContent = "Pro Active ✓";
      el.classList.add("is-pro");
    } else {
      el.textContent = `Unlock Pro · ${SITE_CONFIG.proPriceDisplay}`;
      el.classList.remove("is-pro");
    }
  });

  // Update any batch limit banners
  document.querySelectorAll("[data-pro-upsell]").forEach((el) => {
    el.hidden = isPro;
  });

  window.dispatchEvent(new CustomEvent("browsertools:prochange", { detail: state }));
}

export async function initCommon() {
  const state = await getStoredLicenseState();
  applyProUi(state);

  // Mobile nav toggle
  const toggle = document.querySelector("[data-nav-toggle]");
  const nav = document.querySelector("[data-nav-links]");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }
}

export function isProActive() {
  return Boolean(proState?.active);
}

export function showProNotice(container, message) {
  if (!container) return;
  container.innerHTML = `
    <div class="pro-gate-banner" role="alert">
      <div>
        <strong>Batch processing is a Pro feature</strong>
        <p>${message}</p>
      </div>
      <a class="btn btn-primary btn-sm" href="${withBase("/pro/")}">Unlock Pro (${SITE_CONFIG.proPriceDisplay} one-time)</a>
    </div>
  `;
  container.hidden = false;
}

window.BrowserTools = {
  isProActive,
  refreshPro: async () => {
    const state = await getStoredLicenseState();
    applyProUi(state);
    return state;
  },
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initCommon);
} else {
  initCommon();
}
