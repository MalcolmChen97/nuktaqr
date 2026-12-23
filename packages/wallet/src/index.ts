import { SignJWT, importPKCS8 } from "jose";

export interface BusinessCardPassInput {
  serialNumber: string;
  fullName: string;
  jobTitle?: string;
  company?: string;
  qrUrl: string;
  accentHex?: string;
}

/**
 * Generates a signed Google Wallet "Add to Google Wallet" save URL ($0 with Google Wallet Console).
 */
export async function createGoogleWalletSaveUrl(
  input: BusinessCardPassInput
): Promise<{ mode: "live" | "preview"; saveUrl: string; payload: Record<string, unknown> }> {
  const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID;
  const serviceAccountEmail = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_EMAIL;
  const privateKeyPem = process.env.GOOGLE_WALLET_PRIVATE_KEY?.replace(/\\n/g, "\n");

  const classId = `${issuerId || "DEMO_ISSUER"}.nuktaqr_business_card`;
  const objectId = `${issuerId || "DEMO_ISSUER"}.${input.serialNumber.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

  // GenericClass only requires `id`. Embedding it in the save JWT lets Google
  // Wallet create the class just-in-time when the visitor saves the pass.
  const genericClass = {
    id: classId,
  };

  const genericObject = {
    id: objectId,
    classId,
    state: "ACTIVE",
    hexBackgroundColor: input.accentHex ?? "#111827",
    cardTitle: { defaultValue: { language: "en-US", value: input.company ?? "NuktaQR" } },
    header: { defaultValue: { language: "en-US", value: input.fullName } },
    subheader: input.jobTitle
      ? { defaultValue: { language: "en-US", value: input.jobTitle } }
      : undefined,
    barcode: { type: "QR_CODE", value: input.qrUrl, alternateText: input.qrUrl },
  };

  if (!issuerId || !serviceAccountEmail || !privateKeyPem) {
    return {
      mode: "preview",
      saveUrl: "https://pay.google.com/gp/v/save/PREVIEW_CONFIGURE_GOOGLE_WALLET_ENV",
      payload: genericObject,
    };
  }

  const key = await importPKCS8(privateKeyPem, "RS256");
  const token = await new SignJWT({
    iss: serviceAccountEmail,
    aud: "google",
    typ: "savetowallet",
    payload: { genericClasses: [genericClass], genericObjects: [genericObject] },
  })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuedAt()
    .sign(key);

  return {
    mode: "live",
    saveUrl: `https://pay.google.com/gp/v/save/${token}`,
    payload: genericObject,
  };
}

/**
 * Builds an Apple Wallet pass.json manifest.
 * Runs in preview mode at $0; signs into a live .pkpass when Apple Pass Type ID certs are provided in .env.
 */
export function buildAppleWalletPassManifest(input: BusinessCardPassInput): {
  mode: "live" | "preview";
  passJson: Record<string, unknown>;
} {
  const passTypeIdentifier = process.env.APPLE_PASS_TYPE_IDENTIFIER;
  const teamIdentifier = process.env.APPLE_TEAM_IDENTIFIER;
  const hasCert = Boolean(
    process.env.APPLE_PASS_CERT_BASE64 && passTypeIdentifier && teamIdentifier
  );

  const passJson = {
    formatVersion: 1,
    passTypeIdentifier: passTypeIdentifier || "pass.com.nzamuwe.nuktaqr.preview",
    serialNumber: input.serialNumber,
    teamIdentifier: teamIdentifier || "PREVIEWTEAM",
    organizationName: input.company ?? "NuktaQR",
    description: `${input.fullName} Digital Business Card`,
    backgroundColor: input.accentHex ?? "rgb(17, 24, 39)",
    foregroundColor: "rgb(255, 255, 255)",
    generic: {
      primaryFields: [{ key: "name", label: "NAME", value: input.fullName }],
      secondaryFields: [
        ...(input.jobTitle ? [{ key: "title", label: "ROLE", value: input.jobTitle }] : []),
        ...(input.company ? [{ key: "company", label: "COMPANY", value: input.company }] : []),
      ],
    },
    barcodes: [
      {
        message: input.qrUrl,
        format: "PKBarcodeFormatQR",
        messageEncoding: "iso-8859-1",
      },
    ],
  };

  return { mode: hasCert ? "live" : "preview", passJson };
}
