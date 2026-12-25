import { SITE_CONFIG } from "./config.js";

export function base64UrlToBytes(b64url) {
  if (typeof b64url !== "string" || !/^[A-Za-z0-9_-]+$/.test(b64url)) {
    throw new Error("Invalid base64url string");
  }
  const padLen = (4 - (b64url.length % 4)) % 4;
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(padLen);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export function bytesToBase64Url(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = "";
  for (let i = 0; i < arr.length; i++) {
    bin += String.fromCharCode(arr[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Verifies a Wild Canary WC1 offline Ed25519 license key.
 * Format: WC1.<payload_b64url>.<sig_b64url>
 * Signature covers UTF-8 bytes of "WC1.<payload_b64url>".
 */
export async function verifyLicenseKey(
  licenseKey,
  {
    publicKeyB64Url = SITE_CONFIG.LICENSE_PUBLIC_KEY_B64URL,
    expectedProduct = SITE_CONFIG.productId,
    nowMs = Date.now(),
  } = {}
) {
  if (typeof licenseKey !== "string") {
    return { valid: false, error: "License key must be a string." };
  }
  const trimmed = licenseKey.trim();
  const parts = trimmed.split(".");
  if (parts.length !== 3 || parts[0] !== "WC1" || !parts[1] || !parts[2]) {
    return { valid: false, error: "Invalid license key format. Expected WC1.<payload>.<signature>." };
  }

  const [prefix, payloadB64Url, sigB64Url] = parts;

  if (!publicKeyB64Url || publicKeyB64Url.startsWith("REPLACE_WITH_")) {
    return { valid: false, error: "Pro license public key is not configured yet." };
  }

  let pubKeyBytes;
  let sigBytes;
  let payloadBytes;
  try {
    pubKeyBytes = base64UrlToBytes(publicKeyB64Url);
    sigBytes = base64UrlToBytes(sigB64Url);
    payloadBytes = base64UrlToBytes(payloadB64Url);
  } catch {
    return { valid: false, error: "Malformed base64url encoding in license key." };
  }

  if (pubKeyBytes.length !== 32) {
    return { valid: false, error: "Invalid Ed25519 public key length." };
  }
  if (sigBytes.length !== 64) {
    return { valid: false, error: "Invalid Ed25519 signature length." };
  }

  let cryptoKey;
  try {
    cryptoKey = await crypto.subtle.importKey(
      "raw",
      pubKeyBytes,
      { name: "Ed25519" },
      false,
      ["verify"]
    );
  } catch (err) {
    return { valid: false, error: `Web Crypto Ed25519 unavailable: ${err?.message || err}` };
  }

  const signingInput = new TextEncoder().encode(`${prefix}.${payloadB64Url}`);
  let verified = false;
  try {
    verified = await crypto.subtle.verify({ name: "Ed25519" }, cryptoKey, sigBytes, signingInput);
  } catch {
    verified = false;
  }

  if (!verified) {
    return { valid: false, error: "License signature verification failed." };
  }

  let payload;
  try {
    payload = JSON.parse(new TextDecoder().decode(payloadBytes));
  } catch {
    return { valid: false, error: "License payload is not valid JSON." };
  }

  if (!payload || typeof payload !== "object") {
    return { valid: false, error: "Invalid license payload." };
  }
  if (payload.v !== 1) {
    return { valid: false, error: `Unsupported license version: ${payload.v}` };
  }
  if (payload.product !== expectedProduct) {
    return { valid: false, error: `License is for "${payload.product}", not "${expectedProduct}".` };
  }
  if (typeof payload.plan !== "string" || !payload.plan) {
    return { valid: false, error: "Missing license plan." };
  }
  if (typeof payload.email_hash !== "string" || !payload.email_hash) {
    return { valid: false, error: "Missing license email_hash." };
  }
  if (typeof payload.session_id !== "string" || !payload.session_id) {
    return { valid: false, error: "Missing license session_id." };
  }
  if (typeof payload.iat !== "number" || !Number.isFinite(payload.iat)) {
    return { valid: false, error: "Invalid license issued-at timestamp." };
  }
  if (payload.exp !== null && (typeof payload.exp !== "number" || payload.exp * 1000 < nowMs)) {
    return { valid: false, error: "License key has expired." };
  }

  return { valid: true, payload };
}

export async function getStoredLicenseState(options = {}) {
  try {
    if (typeof localStorage === "undefined") return { active: false, payload: null, key: null };
    const saved = localStorage.getItem(SITE_CONFIG.licenseStorageKey);
    if (!saved) return { active: false, payload: null, key: null };
    const res = await verifyLicenseKey(saved, options);
    if (!res.valid) {
      return { active: false, payload: null, key: saved, error: res.error };
    }
    return { active: true, payload: res.payload, key: saved };
  } catch {
    return { active: false, payload: null, key: null };
  }
}

export async function activateLicenseKey(licenseKey, options = {}) {
  const res = await verifyLicenseKey(licenseKey, options);
  if (!res.valid) return res;
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(SITE_CONFIG.licenseStorageKey, licenseKey.trim());
  }
  return res;
}

export function clearStoredLicense() {
  if (typeof localStorage !== "undefined") {
    localStorage.removeItem(SITE_CONFIG.licenseStorageKey);
  }
}
