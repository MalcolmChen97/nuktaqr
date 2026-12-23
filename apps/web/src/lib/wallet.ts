import { createSign } from "node:crypto";

export interface WalletPassInput {
  serialNumber: string;
  fullName: string;
  jobTitle?: string;
  company?: string;
  qrUrl: string;
  accentHex?: string;
  passType?: "business-card" | "event-ticket";
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

export function buildGoogleWalletSaveUrl(
  input: WalletPassInput,
  config?: {
    issuerId?: string;
    serviceAccountEmail?: string;
    privateKey?: string;
    origins?: string[];
  }
) {
  const issuerId = config?.issuerId || process.env.GOOGLE_WALLET_ISSUER_ID || "";
  const serviceAccountEmail =
    config?.serviceAccountEmail || process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL || "";
  const rawKey = config?.privateKey || process.env.GOOGLE_WALLET_PRIVATE_KEY || "";
  const privateKey = rawKey.replace(/\\n/g, "\n");
  const origins = config?.origins || [
    process.env.NEXT_PUBLIC_APP_URL || "https://qr.nzamuwe.com",
  ];

  const classId = `${issuerId || "UNCONFIGURED_ISSUER"}.nuktaqr_${input.passType || "business_card"}`;
  const objectId = `${issuerId || "UNCONFIGURED_ISSUER"}.${input.serialNumber.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

  // GenericClass only requires `id`. Embedding it in the save JWT lets Google
  // Wallet create the class just-in-time when the visitor saves the pass.
  // classTemplateInfo is optional; Google falls back to default field display.
  const genericClass = {
    id: classId,
  };

  const genericObject = {
    id: objectId,
    classId,
    state: "ACTIVE",
    hexBackgroundColor: input.accentHex || "#0F172A",
    cardTitle: {
      defaultValue: { language: "en-US", value: input.company || "NuktaQR" },
    },
    header: {
      defaultValue: { language: "en-US", value: input.fullName },
    },
    subheader: input.jobTitle
      ? { defaultValue: { language: "en-US", value: input.jobTitle } }
      : undefined,
    barcode: {
      type: "QR_CODE",
      value: input.qrUrl,
      alternateText: input.serialNumber,
    },
  };

  if (!issuerId || !serviceAccountEmail || !privateKey) {
    return {
      provider: "google" as const,
      signed: false,
      saveUrl: null,
      objectPayload: genericObject,
      note: "Add GOOGLE_WALLET_ISSUER_ID, GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL, and GOOGLE_WALLET_PRIVATE_KEY ($0 Google Wallet Issuer account) to sign live Save to Google Wallet links.",
    };
  }

  const header = { alg: "RS256", typ: "JWT" };
  const claims = {
    iss: serviceAccountEmail,
    aud: "google",
    typ: "savetowallet",
    iat: Math.floor(Date.now() / 1000),
    origins,
    payload: {
      genericClasses: [genericClass],
      genericObjects: [genericObject],
    },
  };

  const signingInput = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(
    JSON.stringify(claims)
  )}`;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(privateKey));
  const jwt = `${signingInput}.${signature}`;

  return {
    provider: "google" as const,
    signed: true,
    jwt,
    saveUrl: `https://pay.google.com/gp/v/save/${jwt}`,
    objectPayload: genericObject,
  };
}

export function buildAppleWalletDeferredPass(input: WalletPassInput) {
  const passTypeIdentifier =
    process.env.APPLE_PASS_TYPE_IDENTIFIER || "pass.com.nzamuwe.nuktaqr";
  const teamIdentifier = process.env.APPLE_TEAM_IDENTIFIER || "PENDING_APPLE_DEV";

  const passJson = {
    formatVersion: 1,
    passTypeIdentifier,
    serialNumber: input.serialNumber,
    teamIdentifier,
    organizationName: input.company || "NuktaQR",
    description: `${input.fullName} Digital Card`,
    backgroundColor: input.accentHex || "#0F172A",
    foregroundColor: "#FFFFFF",
    barcode: {
      message: input.qrUrl,
      format: "PKBarcodeFormatQR",
      messageEncoding: "iso-8859-1",
    },
    generic: {
      primaryFields: [{ key: "name", label: "NAME", value: input.fullName }],
      secondaryFields: [
        ...(input.jobTitle ? [{ key: "title", label: "TITLE", value: input.jobTitle }] : []),
        ...(input.company ? [{ key: "company", label: "COMPANY", value: input.company }] : []),
      ],
    },
  };

  return {
    provider: "apple" as const,
    signed: false,
    status: "deferred_paid_signing" as const,
    passJson,
    nextStep:
      "Apple Wallet .pkpass signing requires an Apple Developer Program membership ($99/yr) to issue APPLE_PASS_CERT_BASE64 and APPLE_WWDR_CERT_BASE64. Deferred for later; manifest is ready.",
  };
}
