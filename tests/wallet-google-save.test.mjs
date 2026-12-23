import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  APPLE_WALLET_DEFERRED_STATUS,
  GOOGLE_WALLET_ERROR_STATUS,
  GOOGLE_WALLET_READY_STATUS,
  GOOGLE_WALLET_UNCONFIGURED_STATUS,
  getGoogleWalletSaveUrl,
  interpretAppleWalletApiResult,
  interpretGoogleWalletApiResult,
  interpretWalletApiResult,
} from "../apps/web/src/lib/google-wallet-save.ts";
import { buildAppleWalletDeferredPass, buildGoogleWalletSaveUrl } from "../apps/web/src/lib/wallet.ts";

const GOOGLE_WALLET_JWT_SAFE_LENGTH = 1800;

function decodeJwtPayload(jwt) {
  const payload = jwt.split(".")[1];
  assert.equal(typeof payload, "string");
  const padded = payload.replace(/-/g, "+").replace(/_/g, "/");
  return JSON.parse(Buffer.from(padded, "base64").toString("utf8"));
}

const webSrc = path.resolve("apps/web/src");
const LIVE_SAVE_URL =
  "https://pay.google.com/gp/v/save/eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.payload.signature";

test("live Google Wallet API contract opens a signed save URL without a mode field", () => {
  const liveResponse = {
    provider: "google",
    signed: true,
    jwt: "header.payload.signature",
    saveUrl: LIVE_SAVE_URL,
    objectPayload: { id: "issuer.nukta-demo" },
  };

  assert.equal(getGoogleWalletSaveUrl(liveResponse), LIVE_SAVE_URL);
  assert.deepEqual(interpretGoogleWalletApiResult(true, liveResponse), {
    saveUrl: LIVE_SAVE_URL,
    status: GOOGLE_WALLET_READY_STATUS,
  });
  assert.deepEqual(interpretWalletApiResult("google", true, liveResponse), {
    saveUrl: LIVE_SAVE_URL,
    status: GOOGLE_WALLET_READY_STATUS,
  });
});

test("legacy mode=live Google Wallet responses still open when a real save URL is present", () => {
  const legacyLive = {
    mode: "live",
    saveUrl: LIVE_SAVE_URL,
    payload: { id: "issuer.nukta-demo" },
  };
  assert.equal(getGoogleWalletSaveUrl(legacyLive), LIVE_SAVE_URL);
});

test("unsigned, preview, and invalid Google Wallet responses stay closed", () => {
  assert.equal(
    getGoogleWalletSaveUrl({
      provider: "google",
      signed: false,
      saveUrl: null,
      note: "Add GOOGLE_WALLET_ISSUER_ID",
    }),
    null
  );
  assert.deepEqual(
    interpretGoogleWalletApiResult(true, {
      provider: "google",
      signed: false,
      saveUrl: null,
    }),
    { saveUrl: null, status: GOOGLE_WALLET_UNCONFIGURED_STATUS }
  );
  assert.equal(
    getGoogleWalletSaveUrl({
      mode: "preview",
      saveUrl: "https://pay.google.com/gp/v/save/PREVIEW_CONFIGURE_GOOGLE_WALLET_ENV",
    }),
    null
  );
  assert.deepEqual(
    interpretGoogleWalletApiResult(true, {
      mode: "preview",
      saveUrl: "https://pay.google.com/gp/v/save/PREVIEW_CONFIGURE_GOOGLE_WALLET_ENV",
    }),
    { saveUrl: null, status: GOOGLE_WALLET_UNCONFIGURED_STATUS }
  );
  assert.equal(getGoogleWalletSaveUrl({ signed: true, saveUrl: "https://example.com/not-wallet" }), null);
  assert.deepEqual(interpretGoogleWalletApiResult(false, { error: "bad request" }), {
    saveUrl: null,
    status: GOOGLE_WALLET_ERROR_STATUS,
  });
  assert.deepEqual(interpretGoogleWalletApiResult(true, { signed: true }), {
    saveUrl: null,
    status: GOOGLE_WALLET_UNCONFIGURED_STATUS,
  });
});

test("buildGoogleWalletSaveUrl signed responses satisfy the client save-link contract", () => {
  const { privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });

  const signed = buildGoogleWalletSaveUrl(
    {
      serialNumber: "nukta-demo",
      fullName: "Demo User",
      qrUrl: "https://qr.nzamuwe.com/p/demo",
    },
    {
      issuerId: "3388000000000000000",
      serviceAccountEmail: "wallet@example.iam.gserviceaccount.com",
      privateKey,
      origins: ["https://qr.nzamuwe.com"],
    }
  );

  assert.equal(signed.signed, true);
  assert.equal("mode" in signed, false);
  assert.equal(typeof signed.saveUrl, "string");
  assert.match(signed.saveUrl, /^https:\/\/pay\.google\.com\/gp\/v\/save\//);
  assert.equal(getGoogleWalletSaveUrl(signed), signed.saveUrl);
  assert.equal(interpretGoogleWalletApiResult(true, signed).saveUrl, signed.saveUrl);

  const claims = decodeJwtPayload(signed.jwt);
  assert.equal(claims.aud, "google");
  assert.equal(claims.typ, "savetowallet");
  assert.equal(claims.iss, "wallet@example.iam.gserviceaccount.com");
  assert.deepEqual(claims.origins, ["https://qr.nzamuwe.com"]);
  assert.equal(Array.isArray(claims.payload.genericClasses), true);
  assert.equal(claims.payload.genericClasses.length, 1);
  assert.equal(claims.payload.genericClasses[0].id, "3388000000000000000.nuktaqr_business_card");
  assert.equal(claims.payload.genericObjects.length, 1);
  assert.equal(claims.payload.genericObjects[0].id, "3388000000000000000.nukta-demo");
  assert.equal(
    claims.payload.genericObjects[0].classId,
    claims.payload.genericClasses[0].id
  );
  assert.equal(claims.payload.genericObjects[0].cardTitle.defaultValue.value, "NuktaQR");
  assert.equal(claims.payload.genericObjects[0].header.defaultValue.value, "Demo User");
  assert.equal(signed.jwt.length <= GOOGLE_WALLET_JWT_SAFE_LENGTH, true);

  const previousIssuer = process.env.GOOGLE_WALLET_ISSUER_ID;
  const previousEmail = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL;
  const previousKey = process.env.GOOGLE_WALLET_PRIVATE_KEY;
  delete process.env.GOOGLE_WALLET_ISSUER_ID;
  delete process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL;
  delete process.env.GOOGLE_WALLET_PRIVATE_KEY;
  try {
    const unsigned = buildGoogleWalletSaveUrl({
      serialNumber: "nukta-demo",
      fullName: "Demo User",
      qrUrl: "https://qr.nzamuwe.com/p/demo",
    });
    assert.equal(unsigned.signed, false);
    assert.equal(unsigned.saveUrl, null);
    assert.equal(getGoogleWalletSaveUrl(unsigned), null);
    assert.equal(
      interpretGoogleWalletApiResult(true, unsigned).status,
      GOOGLE_WALLET_UNCONFIGURED_STATUS
    );
  } finally {
    if (previousIssuer === undefined) delete process.env.GOOGLE_WALLET_ISSUER_ID;
    else process.env.GOOGLE_WALLET_ISSUER_ID = previousIssuer;
    if (previousEmail === undefined) delete process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL;
    else process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL = previousEmail;
    if (previousKey === undefined) delete process.env.GOOGLE_WALLET_PRIVATE_KEY;
    else process.env.GOOGLE_WALLET_PRIVATE_KEY = previousKey;
  }
});

test("signed save JWT embeds the Generic Pass class referenced by the object", () => {
  const { privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });

  const signed = buildGoogleWalletSaveUrl(
    {
      serialNumber: "nukta-demo",
      fullName: "Demo User",
      jobTitle: "Founder",
      company: "NuktaQR",
      qrUrl: "https://qr.nzamuwe.com/p/demo",
    },
    {
      issuerId: "3388000000023264978",
      serviceAccountEmail: "nuktaqr-wallet@nuktaqr.iam.gserviceaccount.com",
      privateKey,
      origins: ["https://qr.nzamuwe.com"],
    }
  );

  const claims = decodeJwtPayload(signed.jwt);
  const genericClass = claims.payload.genericClasses[0];
  const genericObject = claims.payload.genericObjects[0];

  assert.equal(genericClass.id, "3388000000023264978.nuktaqr_business_card");
  assert.equal(genericObject.classId, genericClass.id);
  assert.equal(genericObject.id, "3388000000023264978.nukta-demo");
  assert.equal(genericObject.state, "ACTIVE");
  assert.equal(genericObject.subheader.defaultValue.value, "Founder");
  assert.equal("classTemplateInfo" in genericClass, false);
  assert.equal(signed.jwt.length <= GOOGLE_WALLET_JWT_SAFE_LENGTH, true);
});

test("event-ticket save JWTs keep class and object IDs aligned", () => {
  const { privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });

  const signed = buildGoogleWalletSaveUrl(
    {
      serialNumber: "ticket 42",
      fullName: "Ada Lovelace",
      qrUrl: "https://qr.nzamuwe.com/p/event",
      passType: "event-ticket",
    },
    {
      issuerId: "3388000000023264978",
      serviceAccountEmail: "nuktaqr-wallet@nuktaqr.iam.gserviceaccount.com",
      privateKey,
    }
  );

  const claims = decodeJwtPayload(signed.jwt);
  assert.equal(claims.payload.genericClasses[0].id, "3388000000023264978.nuktaqr_event-ticket");
  assert.equal(claims.payload.genericObjects[0].classId, claims.payload.genericClasses[0].id);
  assert.equal(claims.payload.genericObjects[0].id, "3388000000023264978.ticket_42");
});

test("Apple Wallet deferred responses keep the existing visitor message", () => {
  const apple = buildAppleWalletDeferredPass({
    serialNumber: "nukta-demo",
    fullName: "Demo User",
    qrUrl: "https://qr.nzamuwe.com/p/demo",
  });

  assert.equal(apple.provider, "apple");
  assert.equal(apple.signed, false);
  assert.equal(apple.status, "deferred_paid_signing");
  assert.equal("mode" in apple, false);
  assert.deepEqual(interpretAppleWalletApiResult(true, apple), {
    saveUrl: null,
    status: APPLE_WALLET_DEFERRED_STATUS,
  });
  assert.deepEqual(interpretWalletApiResult("apple", true, apple), {
    saveUrl: null,
    status: APPLE_WALLET_DEFERRED_STATUS,
  });
});

test("PublicSolutionClient opens Google Wallet from the shared signed-save helper", () => {
  const src = fs.readFileSync(path.join(webSrc, "components/PublicSolutionClient.tsx"), "utf8");
  assert.match(src, /interpretWalletApiResult/);
  assert.match(src, /window\.open\(outcome\.saveUrl/);
  assert.match(src, /Add to Google Wallet/);
  assert.match(src, /Open Google Wallet pass/);
  assert.doesNotMatch(src, /data\.mode === ["']live["']/);
});
