import test from "node:test";
import assert from "node:assert/strict";
import { bytesToBase64Url, verifyLicenseKey } from "../src/lib/license.js";

async function generateTestKeypair() {
  const kp = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const rawPub = new Uint8Array(await crypto.subtle.exportKey("raw", kp.publicKey));
  return {
    privateKey: kp.privateKey,
    publicKeyB64Url: bytesToBase64Url(rawPub),
  };
}

async function signPayload(payload, privateKey) {
  const payloadB64Url = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const signingInput = new TextEncoder().encode(`WC1.${payloadB64Url}`);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "Ed25519" }, privateKey, signingInput));
  return `WC1.${payloadB64Url}.${bytesToBase64Url(sig)}`;
}

test("WC1 Ed25519 license verification accepts valid browsertools lifetime Pro key", async () => {
  const { privateKey, publicKeyB64Url } = await generateTestKeypair();
  const payload = {
    v: 1,
    product: "browsertools",
    plan: "pro_lifetime",
    email_hash: "sha256:abc123def456",
    session_id: "cs_test_1234567890",
    iat: Math.floor(Date.now() / 1000),
    exp: null,
  };
  const key = await signPayload(payload, privateKey);

  const res = await verifyLicenseKey(key, { publicKeyB64Url });
  assert.equal(res.valid, true);
  assert.equal(res.payload.product, "browsertools");
  assert.equal(res.payload.plan, "pro_lifetime");
  assert.equal(res.payload.exp, null);
});

test("WC1 Ed25519 license verification rejects wrong product", async () => {
  const { privateKey, publicKeyB64Url } = await generateTestKeypair();
  const key = await signPayload(
    {
      v: 1,
      product: "promptshelf",
      plan: "pro_lifetime",
      email_hash: "sha256:abc",
      session_id: "cs_test_999",
      iat: Math.floor(Date.now() / 1000),
      exp: null,
    },
    privateKey
  );

  const res = await verifyLicenseKey(key, { publicKeyB64Url });
  assert.equal(res.valid, false);
  assert.match(res.error, /not "browsertools"/);
});

test("WC1 Ed25519 license verification rejects tampered payload or signature", async () => {
  const { privateKey, publicKeyB64Url } = await generateTestKeypair();
  const key = await signPayload(
    {
      v: 1,
      product: "browsertools",
      plan: "pro_lifetime",
      email_hash: "sha256:abc",
      session_id: "cs_test_tamper",
      iat: Math.floor(Date.now() / 1000),
      exp: null,
    },
    privateKey
  );

  const [prefix, payloadPart, sigPart] = key.split(".");
  // Flip one character in payload
  const flippedPayload = (payloadPart[0] === "A" ? "B" : "A") + payloadPart.slice(1);
  const tamperedPayloadRes = await verifyLicenseKey(`${prefix}.${flippedPayload}.${sigPart}`, {
    publicKeyB64Url,
  });
  assert.equal(tamperedPayloadRes.valid, false);

  // Flip one character in signature
  const flippedSig = (sigPart[0] === "A" ? "B" : "A") + sigPart.slice(1);
  const tamperedSigRes = await verifyLicenseKey(`${prefix}.${payloadPart}.${flippedSig}`, {
    publicKeyB64Url,
  });
  assert.equal(tamperedSigRes.valid, false);
});

test("WC1 Ed25519 license verification rejects expired or malformed keys", async () => {
  const { privateKey, publicKeyB64Url } = await generateTestKeypair();
  const expiredKey = await signPayload(
    {
      v: 1,
      product: "browsertools",
      plan: "pro_monthly",
      email_hash: "sha256:exp",
      session_id: "cs_test_exp",
      iat: 1700000000,
      exp: 1700000100,
    },
    privateKey
  );

  const expRes = await verifyLicenseKey(expiredKey, { publicKeyB64Url });
  assert.equal(expRes.valid, false);
  assert.match(expRes.error, /expired/i);

  const badFmt = await verifyLicenseKey("NOT-A-KEY", { publicKeyB64Url });
  assert.equal(badFmt.valid, false);
});
