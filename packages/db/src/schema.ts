import {
  pgTable,
  pgEnum,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const memberRoleEnum = pgEnum("member_role", [
  "owner",
  "admin",
  "editor",
  "viewer",
]);

export const qrModeEnum = pgEnum("qr_mode", ["static", "dynamic"]);

export const solutionTypeEnum = pgEnum("solution_type", [
  "url",
  "digital-business-card",
  "multi-url",
  "gs1",
  "product",
  "form",
  "pdf",
  "pdf-gallery",
  "pet-id-tag",
  "medical-alert",
  "event-ticket",
  "event",
  "coupon",
  "business",
  "feedback",
  "social-media",
  "google-forms",
  "google-review",
  "facebook",
  "google-maps",
  "vcard",
  "app-download",
  "image-gallery",
  "celebration",
  "menu",
  "wifi",
  "email",
  "sms",
  "phone",
  "whatsapp",
  "upi-payment",
  "text",
]);

export const domainStatusEnum = pgEnum("domain_status", [
  "pending",
  "active",
  "failed",
]);

export const bulkStatusEnum = pgEnum("bulk_status", [
  "queued",
  "processing",
  "completed",
  "failed",
]);

export const walletProviderEnum = pgEnum("wallet_provider", [
  "google",
  "apple",
]);

// --- Users, Auth, MFA & Enterprise SSO ---
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash"),
  mfaEnabled: boolean("mfa_enabled").default(false).notNull(),
  mfaTotpSecretEnc: text("mfa_totp_secret_enc"),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// --- Workspaces & Sub-accounts (RBAC) ---
export const workspaces = pgTable("workspaces", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  parentWorkspaceId: uuid("parent_workspace_id"),
  whiteLabelConfig: jsonb("white_label_config").$type<{
    brandName?: string;
    logoUrl?: string;
    faviconUrl?: string;
    primaryColor?: string;
    hidePoweredBy?: boolean;
    customSmtp?: {
      host: string;
      port: number;
      user: string;
      fromEmail: string;
    };
  }>(),
  adsAnalyticsConfig: jsonb("ads_analytics_config").$type<{
    ga4MeasurementId?: string;
    metaPixelId?: string;
    googleTagManagerId?: string;
    cookieBannerEnabled?: boolean;
  }>(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const workspaceMembers = pgTable(
  "workspace_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" })
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    role: memberRoleEnum("role").default("editor").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("workspace_member_unique").on(t.workspaceId, t.userId)]
);

export const ssoProviders = pgTable("sso_providers", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .references(() => workspaces.id, { onDelete: "cascade" })
    .notNull(),
  protocol: text("protocol").notNull(), // oidc | saml | entra-id
  issuerUrl: text("issuer_url").notNull(),
  clientId: text("client_id").notNull(),
  clientSecretEnc: text("client_secret_enc"),
  scimSyncEnabled: boolean("scim_sync_enabled").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// --- Custom domains ---
export const customDomains = pgTable(
  "custom_domains",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" })
      .notNull(),
    hostname: text("hostname").notNull().unique(),
    cloudflareHostnameId: text("cloudflare_hostname_id"),
    status: domainStatusEnum("status").default("pending").notNull(),
    sslStatus: text("ssl_status").default("pending").notNull(),
    isPrimary: boolean("is_primary").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("custom_domains_workspace_idx").on(t.workspaceId)]
);

// --- Folders & Shared Access ---
export const folders = pgTable(
  "folders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" })
      .notNull(),
    parentId: uuid("parent_id"),
    name: text("name").notNull(),
    sharedWithUserIds: jsonb("shared_with_user_ids").$type<string[]>().default([]).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("folders_workspace_idx").on(t.workspaceId)]
);

// --- File / Asset Manager ---
export const assets = pgTable(
  "assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" })
      .notNull(),
    folderId: uuid("folder_id").references(() => folders.id, { onDelete: "set null" }),
    fileName: text("file_name").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    storageKey: text("storage_key").notNull().unique(),
    publicUrl: text("public_url").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("assets_workspace_idx").on(t.workspaceId)]
);

// --- Bulk Batches (CSV / Excel & Bulk Print Sheets) ---
export const bulkBatches = pgTable("bulk_batches", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .references(() => workspaces.id, { onDelete: "cascade" })
    .notNull(),
  name: text("name").notNull(),
  solutionType: solutionTypeEnum("solution_type").notNull(),
  status: bulkStatusEnum("status").default("queued").notNull(),
  totalRows: integer("total_rows").default(0).notNull(),
  processedRows: integer("processed_rows").default(0).notNull(),
  zipAssetId: uuid("zip_asset_id").references(() => assets.id, { onDelete: "set null" }),
  printSheetAssetId: uuid("print_sheet_asset_id").references(() => assets.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// --- Core QR Codes (All 32 Solutions) ---
export const qrCodes = pgTable(
  "qr_codes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" })
      .notNull(),
    folderId: uuid("folder_id").references(() => folders.id, { onDelete: "set null" }),
    bulkBatchId: uuid("bulk_batch_id").references(() => bulkBatches.id, { onDelete: "set null" }),
    customDomainId: uuid("custom_domain_id").references(() => customDomains.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    mode: qrModeEnum("mode").default("dynamic").notNull(),
    solutionType: solutionTypeEnum("solution_type").default("url").notNull(),
    targetUrl: text("target_url"),
    payload: jsonb("payload").$type<Record<string, unknown>>().default({}).notNull(),
    designConfig: jsonb("design_config").$type<Record<string, unknown>>().default({}).notNull(),
    utmParams: jsonb("utm_params").$type<{
      source?: string;
      medium?: string;
      campaign?: string;
      term?: string;
      content?: string;
    }>(),
    passcodeHash: text("passcode_hash"),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    maxScans: integer("max_scans"),
    scanCount: integer("scan_count").default(0).notNull(),
    nfcEnabled: boolean("nfc_enabled").default(true).notNull(),
    scanAlertEmail: text("scan_alert_email"),
    isActive: boolean("is_active").default(true).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("qr_codes_workspace_idx").on(t.workspaceId),
    uniqueIndex("qr_codes_slug_idx").on(t.slug),
  ]
);

// --- Real-Time Scan Analytics ---
export const scanEvents = pgTable(
  "scan_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    qrCodeId: uuid("qr_code_id")
      .references(() => qrCodes.id, { onDelete: "cascade" })
      .notNull(),
    scannedAt: timestamp("scanned_at", { withTimezone: true }).defaultNow().notNull(),
    ipHash: text("ip_hash").notNull(),
    isUnique: boolean("is_unique").default(true).notNull(),
    country: text("country"),
    region: text("region"),
    city: text("city"),
    latitude: text("latitude"),
    longitude: text("longitude"),
    deviceType: text("device_type"), // mobile | tablet | desktop
    os: text("os"),
    browser: text("browser"),
    referrer: text("referrer"),
  },
  (t) => [
    index("scan_events_qr_time_idx").on(t.qrCodeId, t.scannedAt),
    index("scan_events_ip_idx").on(t.qrCodeId, t.ipHash),
  ]
);

// --- Collected Contacts / Leads & OCR Card Scans ---
export const contacts = pgTable(
  "contacts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" })
      .notNull(),
    qrCodeId: uuid("qr_code_id").references(() => qrCodes.id, { onDelete: "set null" }),
    source: text("source").default("contact-exchange").notNull(), // contact-exchange | lead-form | ocr-reader
    fullName: text("full_name").notNull(),
    email: text("email"),
    phone: text("phone"),
    company: text("company"),
    jobTitle: text("job_title"),
    notes: text("notes"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("contacts_workspace_idx").on(t.workspaceId)]
);

// --- Form & Feedback Responses ---
export const formSubmissions = pgTable(
  "form_submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    qrCodeId: uuid("qr_code_id")
      .references(() => qrCodes.id, { onDelete: "cascade" })
      .notNull(),
    answers: jsonb("answers").$type<Record<string, unknown>>().notNull(),
    rating: integer("rating"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("form_submissions_qr_idx").on(t.qrCodeId)]
);

// --- Event Tickets & Check-In Validation ---
export const eventTickets = pgTable(
  "event_tickets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    qrCodeId: uuid("qr_code_id")
      .references(() => qrCodes.id, { onDelete: "cascade" })
      .notNull(),
    ticketCode: text("ticket_code").notNull().unique(),
    attendeeName: text("attendee_name").notNull(),
    attendeeEmail: text("attendee_email"),
    tier: text("tier").default("general").notNull(),
    checkedIn: boolean("checked_in").default(false).notNull(),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("event_tickets_qr_idx").on(t.qrCodeId)]
);

// --- Wallet Passes (Google Wallet & Apple Wallet) ---
export const walletPasses = pgTable("wallet_passes", {
  id: uuid("id").defaultRandom().primaryKey(),
  qrCodeId: uuid("qr_code_id")
    .references(() => qrCodes.id, { onDelete: "cascade" })
    .notNull(),
  provider: walletProviderEnum("provider").notNull(),
  serialNumber: text("serial_number").notNull().unique(),
  passObjectId: text("pass_object_id"),
  authToken: text("auth_token"),
  lastPushedAt: timestamp("last_pushed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// --- REST API Keys & Webhooks (CRM / Zapier Integrations) ---
export const apiKeys = pgTable("api_keys", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .references(() => workspaces.id, { onDelete: "cascade" })
    .notNull(),
  name: text("name").notNull(),
  keyPrefix: text("key_prefix").notNull(),
  keyHash: text("key_hash").notNull().unique(),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const webhooks = pgTable("webhooks", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .references(() => workspaces.id, { onDelete: "cascade" })
    .notNull(),
  url: text("url").notNull(),
  secret: text("secret").notNull(),
  events: jsonb("events").$type<string[]>().notNull(), // qr.scanned, lead.created, form.submitted, ticket.checked_in
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// --- Security Audit Logs ---
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id").references(() => workspaces.id, { onDelete: "cascade" }),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("audit_logs_workspace_idx").on(t.workspaceId, t.createdAt)]
);
