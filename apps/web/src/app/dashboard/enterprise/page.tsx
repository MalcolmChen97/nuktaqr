"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface OcrExtracted {
  fullName?: string;
  jobTitle?: string;
  company?: string;
  email?: string;
  phone?: string;
  website?: string;
  provider?: string;
}

const SAMPLE_CARD_TEXT =
  "Jane Muthoni\nHead of Growth\nSavannah Labs\njane@savannahlabs.ke\n+254 712 345 678\nhttps://savannahlabs.ke";

export default function EnterprisePage() {
  const router = useRouter();
  const [domains, setDomains] = useState<Array<{ id: string; hostname: string; status: string; sslStatus: string }>>([]);
  const [newHost, setNewHost] = useState("");
  const [subAccounts, setSubAccounts] = useState<Array<{ id: string; name: string; slug: string }>>([]);
  const [newSub, setNewSub] = useState("");
  const [apiKeys, setApiKeys] = useState<Array<{ id: string; name: string; keyPrefix: string }>>([]);
  const [newKeyName, setNewKeyName] = useState("");
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [webhooks, setWebhooks] = useState<Array<{ id: string; url: string; events: string[] }>>([]);
  const [newWebhookUrl, setNewWebhookUrl] = useState("");

  // OCR state (text OR image upload -> Gemini Vision)
  const [ocrInput, setOcrInput] = useState("");
  const [ocrImageBase64, setOcrImageBase64] = useState<string | null>(null);
  const [ocrMimeType, setOcrMimeType] = useState<string | null>(null);
  const [ocrFileName, setOcrFileName] = useState<string | null>(null);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrResult, setOcrResult] = useState<OcrExtracted | null>(null);

  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function loadAll() {
    const [dRes, tRes, kRes, wRes] = await Promise.all([
      fetch("/api/v1/domains"),
      fetch("/api/v1/team"),
      fetch("/api/v1/keys"),
      fetch("/api/v1/webhooks"),
    ]);
    if (dRes.status === 401) {
      router.push("/login");
      return;
    }
    if (dRes.ok) setDomains((await dRes.json()).data ?? []);
    if (tRes.ok) setSubAccounts((await tRes.json()).subAccounts ?? []);
    if (kRes.ok) setApiKeys((await kRes.json()).data ?? []);
    if (wRes.ok) setWebhooks((await wRes.json()).data ?? []);
  }

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addDomain(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/v1/domains", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hostname: newHost.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error ?? "Failed to add custom domain." });
      return;
    }
    setFeedback({ type: "ok", text: data.dnsInstruction ?? `Added ${newHost.trim()}.` });
    setNewHost("");
    await loadAll();
  }

  async function createSubAccount(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/v1/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "create-subaccount", name: newSub.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error ?? "Failed to create sub-account." });
      return;
    }
    setFeedback({ type: "ok", text: `Created workspace "${newSub.trim()}".` });
    setNewSub("");
    await loadAll();
  }

  async function createApiKey(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/v1/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newKeyName.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error ?? "Failed to generate API key." });
      return;
    }
    setCreatedKey(data.plaintextKey);
    setNewKeyName("");
    await loadAll();
  }

  async function addWebhook(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/v1/webhooks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: newWebhookUrl.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: data.error ?? "Failed to register webhook." });
      return;
    }
    setFeedback({ type: "ok", text: "Outbound webhook added." });
    setNewWebhookUrl("");
    await loadAll();
  }

  function handleCardImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? "");
      const base64 = (dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl) ?? null;
      setOcrImageBase64(base64);
      setOcrMimeType(file.type || "image/jpeg");
      setOcrFileName(file.name);
    };
    reader.readAsDataURL(file);
  }

  async function runOcr(saveToContacts: boolean) {
    if (!ocrInput.trim() && !ocrImageBase64) {
      setFeedback({
        type: "err",
        text: "Upload a business card photo or paste card text before extracting.",
      });
      return;
    }
    setOcrBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/ocr/business-card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText: ocrInput.trim() || undefined,
          imageBase64: ocrImageBase64 || undefined,
          mimeType: ocrMimeType || undefined,
          saveToContacts,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error ?? "OCR extraction failed." });
        return;
      }
      setOcrResult(data.data ?? null);
      if (saveToContacts) {
        setFeedback({ type: "ok", text: "Extracted fields and saved contact to Contacts & Forms." });
      }
    } catch {
      setFeedback({ type: "err", text: "Network error during OCR extraction." });
    } finally {
      setOcrBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0E1726]">Domains, Team & API</h1>
          <p className="mt-1 text-sm text-[#526075]">
            Manage custom domains, sub-accounts, API keys, webhooks, and business card OCR.
          </p>
        </div>
        <a
          href="/api/v1/gdpr/export"
          className="rounded-lg border border-[#E2E7EE] bg-white px-4 py-2 text-xs font-semibold text-[#0E1726] hover:bg-slate-50"
        >
          Download GDPR data export (JSON)
        </a>
      </div>

      {feedback && (
        <p
          className={`rounded-xl border px-4 py-3 text-xs ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.text}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3 rounded-2xl border border-[#E2E7EE] bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-[#0E1726]">Custom domains</h2>
          <form onSubmit={addDomain} className="flex gap-2">
            <label htmlFor="custom-domain-host" className="sr-only">
              Custom domain hostname
            </label>
            <input
              id="custom-domain-host"
              required
              placeholder="qr.clientbrand.com"
              value={newHost}
              onChange={(e) => setNewHost(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 text-xs focus:border-[#0D6E6E] focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-lg bg-[#0D6E6E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0A5757]"
            >
              Add domain
            </button>
          </form>
          {domains.length === 0 ? (
            <p className="text-xs text-[#526075]">No custom domains added yet.</p>
          ) : (
            <div className="space-y-1.5 text-xs">
              {domains.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between rounded-lg bg-[#F7F8FA] px-3 py-2"
                >
                  <code className="font-mono text-[#0E1726]">{d.hostname}</code>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-[#526075]">
                    {d.sslStatus}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3 rounded-2xl border border-[#E2E7EE] bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-[#0E1726]">Sub-Accounts & Workspaces</h2>
          <form onSubmit={createSubAccount} className="flex gap-2">
            <label htmlFor="subaccount-name" className="sr-only">
              Sub-account name
            </label>
            <input
              id="subaccount-name"
              required
              placeholder="Client or department name"
              value={newSub}
              onChange={(e) => setNewSub(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 text-xs focus:border-[#0D6E6E] focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-lg bg-[#0D6E6E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0A5757]"
            >
              Create
            </button>
          </form>
          {subAccounts.length === 0 ? (
            <p className="text-xs text-[#526075]">No sub-accounts created yet.</p>
          ) : (
            <div className="space-y-1.5 text-xs">
              {subAccounts.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-lg bg-[#F7F8FA] px-3 py-2"
                >
                  <strong className="text-[#0E1726]">{s.name}</strong>
                  <code className="font-mono text-[#526075]">{s.slug}</code>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3 rounded-2xl border border-[#E2E7EE] bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-[#0E1726]">REST API & MCP Keys</h2>
          <form onSubmit={createApiKey} className="flex gap-2">
            <label htmlFor="api-key-name" className="sr-only">
              API key name
            </label>
            <input
              id="api-key-name"
              required
              placeholder="Key name (e.g. MCP Assistant)"
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 text-xs focus:border-[#0D6E6E] focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-lg bg-[#0D6E6E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0A5757]"
            >
              Generate
            </button>
          </form>
          {createdKey && (
            <p className="break-all rounded-lg border border-amber-200 bg-amber-50 p-2.5 font-mono text-xs text-amber-900">
              Copy now (shown once): {createdKey}
            </p>
          )}
          {apiKeys.length === 0 ? (
            <p className="text-xs text-[#526075]">No API keys generated yet.</p>
          ) : (
            <div className="space-y-1.5 text-xs">
              {apiKeys.map((k) => (
                <div
                  key={k.id}
                  className="flex items-center justify-between rounded-lg bg-[#F7F8FA] px-3 py-2"
                >
                  <span className="font-medium text-[#0E1726]">{k.name}</span>
                  <code className="font-mono text-[#526075]">{k.keyPrefix}...</code>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3 rounded-2xl border border-[#E2E7EE] bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-[#0E1726]">Outbound Webhooks</h2>
          <form onSubmit={addWebhook} className="flex gap-2">
            <label htmlFor="webhook-url" className="sr-only">
              Webhook URL
            </label>
            <input
              id="webhook-url"
              type="url"
              required
              placeholder="https://hooks.example.com/nuktaqr"
              value={newWebhookUrl}
              onChange={(e) => setNewWebhookUrl(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 text-xs focus:border-[#0D6E6E] focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-lg bg-[#0D6E6E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0A5757]"
            >
              Add hook
            </button>
          </form>
          {webhooks.length === 0 ? (
            <p className="text-xs text-[#526075]">No webhooks configured yet.</p>
          ) : (
            <div className="space-y-1.5 text-xs">
              {webhooks.map((w) => (
                <div key={w.id} className="rounded-lg bg-[#F7F8FA] px-3 py-2">
                  <p className="truncate font-mono text-[#0E1726]">{w.url}</p>
                  <p className="mt-0.5 text-[#526075]">{w.events.join(", ")}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="space-y-4 rounded-2xl border border-[#E2E7EE] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0E1726]">
              Business card reader
            </h2>
            <p className="mt-0.5 text-xs text-[#526075]">
              Upload a photo of a paper business card or paste the text to extract contact fields.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOcrInput(SAMPLE_CARD_TEXT)}
            className="rounded-lg border border-[#E2E7EE] px-3 py-1.5 text-xs font-medium text-[#526075] hover:bg-slate-50 hover:text-[#0E1726]"
          >
            Load sample text
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="cursor-pointer rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-3.5 py-2 text-xs font-semibold text-[#0E1726] hover:bg-slate-100">
            Upload card photo
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleCardImageUpload}
              className="hidden"
            />
          </label>
          {ocrFileName ? (
            <span className="flex items-center gap-2 rounded-full bg-[#0D6E6E]/10 px-3 py-1 text-xs font-medium text-[#0D6E6E]">
              {ocrFileName}
              <button
                type="button"
                onClick={() => {
                  setOcrImageBase64(null);
                  setOcrMimeType(null);
                  setOcrFileName(null);
                }}
                className="font-bold hover:underline"
              >
                ×
              </button>
            </span>
          ) : (
            <span className="text-xs text-[#526075]">
              Supports JPG, PNG, WebP (or paste text below)
            </span>
          )}
        </div>

        <label htmlFor="ocr-raw-text" className="sr-only">
          Business card text
        </label>
        <textarea
          id="ocr-raw-text"
          rows={4}
          placeholder="Or paste business card text here..."
          value={ocrInput}
          onChange={(e) => setOcrInput(e.target.value)}
          className="w-full rounded-lg border border-[#E2E7EE] p-3 font-mono text-xs focus:border-[#0D6E6E] focus:outline-none"
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={ocrBusy}
            onClick={() => runOcr(false)}
            className="rounded-lg border border-[#E2E7EE] bg-white px-3.5 py-2 text-xs font-semibold text-[#0E1726] hover:bg-slate-50 disabled:opacity-50"
          >
            {ocrBusy ? "Extracting..." : "Extract fields"}
          </button>
          <button
            type="button"
            disabled={ocrBusy}
            onClick={() => runOcr(true)}
            className="rounded-lg bg-[#0D6E6E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0A5757] disabled:opacity-50"
          >
            {ocrBusy ? "Saving..." : "Extract & save to Contacts"}
          </button>
        </div>

        {ocrResult && (
          <dl className="grid gap-2 rounded-xl border border-[#E2E7EE] bg-[#F7F8FA] p-4 text-xs sm:grid-cols-3">
            {[
              ["Full name", ocrResult.fullName],
              ["Job title", ocrResult.jobTitle],
              ["Company", ocrResult.company],
              ["Email", ocrResult.email],
              ["Phone", ocrResult.phone],
              ["Website", ocrResult.website],
            ].map(([label, val]) => (
              <div key={String(label)}>
                <dt className="font-medium text-[#526075]">{label}</dt>
                <dd className="mt-0.5 font-semibold text-[#0E1726]">{val || "-"}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
    </main>
  );
}
