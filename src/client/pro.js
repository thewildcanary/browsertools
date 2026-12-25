import { SITE_CONFIG } from "../lib/config.js";
import { activateLicenseKey, clearStoredLicense, getStoredLicenseState } from "../lib/license.js";
import { applyProUi } from "./common.js";

function renderStatus(state) {
  const box = document.getElementById("pro-status-box");
  const deactivateBtn = document.getElementById("deactivate-license-btn");
  if (!box) return;

  if (state.active && state.payload) {
    const issued = new Date(state.payload.iat * 1000).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    box.className = "status-banner status-success";
    box.innerHTML = `
      <strong>Pro Lifetime Active ✓</strong>
      <p>Unlimited batch processing is unlocked and optional ad slots (when enabled) are hidden on this browser. Plan: <code>${state.payload.plan}</code> · Issued: ${issued}</p>
    `;
    if (deactivateBtn) deactivateBtn.hidden = false;
  } else {
    box.className = "status-banner status-info";
    box.innerHTML = `
      <strong>Free Tier Active</strong>
      <p>Every tool works locally for free. Unlock Pro (${SITE_CONFIG.proPriceDisplay} one-time) for unlimited batch processing; Pro also hides optional ad slots (when enabled).</p>
    `;
    if (deactivateBtn) deactivateBtn.hidden = true;
  }
}

async function init() {
  const checkoutLink = document.getElementById("pro-checkout-link");
  const checkoutNote = document.getElementById("pro-checkout-note");
  if (checkoutLink) {
    const isPlaceholder = SITE_CONFIG.PRO_CHECKOUT_URL.includes("REPLACE_WITH_");
    if (isPlaceholder) {
      checkoutLink.href = "#activate-key";
      checkoutLink.addEventListener("click", (e) => {
        e.preventDefault();
        if (checkoutNote) checkoutNote.hidden = false;
      });
    } else {
      checkoutLink.href = SITE_CONFIG.PRO_CHECKOUT_URL;
      checkoutLink.target = "_blank";
      checkoutLink.rel = "noopener noreferrer";
    }
  }

  const form = document.getElementById("license-form");
  const input = document.getElementById("license-key-input");
  const feedback = document.getElementById("license-feedback");
  const deactivateBtn = document.getElementById("deactivate-license-btn");

  const current = await getStoredLicenseState();
  renderStatus(current);

  if (form && input && feedback) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const key = input.value.trim();
      feedback.hidden = false;
      if (!key) {
        feedback.className = "status-banner status-error";
        feedback.textContent = "Please paste your WC1 license key.";
        return;
      }

      const res = await activateLicenseKey(key);
      if (res.valid) {
        feedback.className = "status-banner status-success";
        feedback.textContent = "License verified offline! Pro is now active in this browser.";
        const next = await getStoredLicenseState();
        applyProUi(next);
        renderStatus(next);
        input.value = "";
      } else {
        feedback.className = "status-banner status-error";
        feedback.textContent = res.error || "Invalid license key.";
      }
    });
  }

  if (deactivateBtn) {
    deactivateBtn.addEventListener("click", async () => {
      clearStoredLicense();
      const next = await getStoredLicenseState();
      applyProUi(next);
      renderStatus(next);
      if (feedback) {
        feedback.hidden = false;
        feedback.className = "status-banner status-info";
        feedback.textContent = "License removed from this browser.";
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", init);
