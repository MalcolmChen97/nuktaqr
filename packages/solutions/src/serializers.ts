export interface VCardSocialLink {
  label?: string;
  url: string;
}

export interface VCardInput {
  firstName: string;
  lastName?: string;
  organization?: string;
  title?: string;
  phone?: string;
  email?: string;
  website?: string;
  address?: string;
  note?: string;
  socialLinks?: VCardSocialLink[];
}

export function escapeVCardText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function sanitizeVCardUri(value: string): string {
  return value.replace(/[\r\n]+/g, "").trim();
}

function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function parseSocialLinksText(raw?: unknown): VCardSocialLink[] {
  if (typeof raw !== "string" || !raw) return [];
  const links: VCardSocialLink[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const pipeIdx = trimmed.indexOf("|");
    if (pipeIdx !== -1) {
      const label = trimmed.slice(0, pipeIdx).trim();
      const url = sanitizeVCardUri(trimmed.slice(pipeIdx + 1));
      if (url && isHttpUrl(url)) links.push({ label: label || undefined, url });
    } else {
      const url = sanitizeVCardUri(trimmed);
      if (url && isHttpUrl(url)) links.push({ url });
    }
  }
  return links;
}

export function buildVCard4(input: VCardInput): string {
  const fullName = [input.firstName, input.lastName].filter(Boolean).join(" ").trim();
  const lines = [
    "BEGIN:VCARD",
    "VERSION:4.0",
    `N:${escapeVCardText(input.lastName ?? "")};${escapeVCardText(input.firstName)};;;`,
    `FN:${escapeVCardText(fullName)}`,
  ];
  if (input.organization) lines.push(`ORG:${escapeVCardText(input.organization)}`);
  if (input.title) lines.push(`TITLE:${escapeVCardText(input.title)}`);
  if (input.phone) lines.push(`TEL;TYPE=work,voice:${sanitizeVCardUri(input.phone)}`);
  if (input.email) lines.push(`EMAIL;TYPE=work:${sanitizeVCardUri(input.email)}`);
  if (input.website) lines.push(`URL:${sanitizeVCardUri(input.website)}`);
  if (input.address) lines.push(`ADR;TYPE=work:;;${escapeVCardText(input.address)};;;;`);
  if (input.note) lines.push(`NOTE:${escapeVCardText(input.note)}`);
  for (const link of input.socialLinks ?? []) {
    if (typeof link?.url !== "string") continue;
    const url = sanitizeVCardUri(link.url);
    if (!url || !isHttpUrl(url)) continue;
    const typeToken = (link.label ?? "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "");
    if (typeToken) {
      lines.push(`X-SOCIALPROFILE;type=${typeToken}:${url}`);
    } else {
      lines.push(`URL:${url}`);
    }
  }
  lines.push("END:VCARD");
  return lines.join("\r\n");
}

export function buildWifiPayload(params: {
  ssid: string;
  password?: string;
  encryption?: "WPA" | "WEP" | "nopass";
  hidden?: boolean;
}): string {
  const esc = (v: string) => v.replace(/([\\;,:"])/g, "\\$1");
  const enc = params.encryption ?? "WPA";
  return `WIFI:T:${enc};S:${esc(params.ssid)};P:${esc(params.password ?? "")};H:${params.hidden ? "true" : "false"};;`;
}

export function buildGs1DigitalLink(params: {
  domain: string;
  gtin: string;
  lot?: string;
  serial?: string;
}): string {
  const cleanDomain = params.domain.replace(/\/+$/, "");
  let path = `/01/${encodeURIComponent(params.gtin)}`;
  if (params.lot) path += `/10/${encodeURIComponent(params.lot)}`;
  if (params.serial) path += `/21/${encodeURIComponent(params.serial)}`;
  return `${cleanDomain}${path}`;
}
