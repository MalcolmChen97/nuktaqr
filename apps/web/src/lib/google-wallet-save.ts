const GOOGLE_WALLET_SAVE_PREFIX = "https://pay.google.com/gp/v/save/";
const PREVIEW_SAVE_TOKEN = "PREVIEW_CONFIGURE_GOOGLE_WALLET_ENV";

export const GOOGLE_WALLET_READY_STATUS = "Google Wallet pass is ready.";
export const GOOGLE_WALLET_UNCONFIGURED_STATUS =
  "Wallet pass signing is not configured on this workspace yet.";
export const GOOGLE_WALLET_ERROR_STATUS = "Could not prepare wallet pass right now.";
export const APPLE_WALLET_DEFERRED_STATUS =
  "Apple Wallet passes are not enabled on this workspace yet. Use Save Contact (.vcf) or Google Wallet.";

export interface WalletApiPayload {
  provider?: unknown;
  signed?: unknown;
  saveUrl?: unknown;
  mode?: unknown;
  status?: unknown;
  note?: unknown;
  jwt?: unknown;
}

export type WalletClickOutcome = {
  saveUrl: string | null;
  status: string;
};

function asPayload(data: unknown): WalletApiPayload | null {
  if (!data || typeof data !== "object") return null;
  return data as WalletApiPayload;
}

function readSaveUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const saveUrl = value.trim();
  if (!saveUrl.startsWith(GOOGLE_WALLET_SAVE_PREFIX)) return null;
  const token = saveUrl.slice(GOOGLE_WALLET_SAVE_PREFIX.length);
  if (!token || token === PREVIEW_SAVE_TOKEN || token.startsWith("PREVIEW_")) return null;
  return saveUrl;
}

/**
 * Returns a signed Google Wallet save URL from the live `/api/v1/wallet` contract
 * (`signed: true` + `saveUrl`) or the legacy package contract (`mode: "live"`).
 */
export function getGoogleWalletSaveUrl(data: unknown): string | null {
  const payload = asPayload(data);
  if (!payload) return null;

  const saveUrl = readSaveUrl(payload.saveUrl);
  if (!saveUrl) return null;

  if (payload.signed === true) return saveUrl;
  if (payload.mode === "live" && payload.signed !== false) return saveUrl;
  return null;
}

export function interpretGoogleWalletApiResult(ok: boolean, data: unknown): WalletClickOutcome {
  if (!ok) {
    return { saveUrl: null, status: GOOGLE_WALLET_ERROR_STATUS };
  }

  const saveUrl = getGoogleWalletSaveUrl(data);
  if (saveUrl) {
    return { saveUrl, status: GOOGLE_WALLET_READY_STATUS };
  }

  const payload = asPayload(data);
  if (payload?.signed === false || payload?.mode === "preview" || payload?.saveUrl == null) {
    return { saveUrl: null, status: GOOGLE_WALLET_UNCONFIGURED_STATUS };
  }

  return { saveUrl: null, status: GOOGLE_WALLET_ERROR_STATUS };
}

export function interpretAppleWalletApiResult(ok: boolean, data: unknown): WalletClickOutcome {
  if (!ok) {
    return { saveUrl: null, status: GOOGLE_WALLET_ERROR_STATUS };
  }

  const payload = asPayload(data);
  if (payload?.signed === true && typeof payload.saveUrl === "string" && payload.saveUrl.trim()) {
    return { saveUrl: payload.saveUrl.trim(), status: "Apple Wallet pass is ready." };
  }

  return { saveUrl: null, status: APPLE_WALLET_DEFERRED_STATUS };
}

export function interpretWalletApiResult(
  provider: "google" | "apple",
  ok: boolean,
  data: unknown
): WalletClickOutcome {
  return provider === "google"
    ? interpretGoogleWalletApiResult(ok, data)
    : interpretAppleWalletApiResult(ok, data);
}
