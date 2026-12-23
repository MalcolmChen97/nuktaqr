"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Bucket {
  label: string;
  count: number;
}

interface OverviewData {
  totalScans: number;
  uniqueScans: number;
  byQr: Bucket[];
  byCountry: Bucket[];
  byDevice: Bucket[];
  byOs: Bucket[];
  byBrowser: Bucket[];
}

function BarCard({ title, items }: { title: string; items: Bucket[] }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="rounded-2xl border border-[#E2E7EE] bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-[#0E1726]">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-xs text-[#526075]">No scan data recorded yet.</p>
      ) : (
        <div className="mt-3 space-y-2.5">
          {items.map((item) => (
            <div key={item.label}>
              <div className="flex justify-between gap-2 text-xs">
                <span className="truncate font-medium text-[#0E1726]">{item.label}</span>
                <span className="font-mono text-[#526075]">{item.count}</span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#F7F8FA]">
                <div
                  className="h-full rounded-full bg-[#0D6E6E]"
                  style={{ width: `${Math.round((item.count / max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<OverviewData | null>(null);
  const [ga4, setGa4] = useState("");
  const [metaPixel, setMetaPixel] = useState("");
  const [gtm, setGtm] = useState("");
  const [cookieBanner, setCookieBanner] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    Promise.all([fetch("/api/v1/analytics/overview"), fetch("/api/v1/workspace/settings")])
      .then(async ([aRes, sRes]) => {
        if (aRes.status === 401) {
          router.push("/login");
          return;
        }
        if (aRes.ok) setData(await aRes.json());
        if (sRes.ok) {
          const cfg = (await sRes.json()).adsAnalyticsConfig ?? {};
          setGa4(cfg.ga4MeasurementId ?? "");
          setMetaPixel(cfg.metaPixelId ?? "");
          setGtm(cfg.googleTagManagerId ?? "");
          setCookieBanner(cfg.cookieBannerEnabled ?? true);
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function savePixels(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/workspace/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ga4MeasurementId: ga4.trim() || undefined,
          metaPixelId: metaPixel.trim() || undefined,
          googleTagManagerId: gtm.trim() || undefined,
          cookieBannerEnabled: cookieBanner,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setFeedback({ type: "err", text: body.error ?? "Failed to save pixel settings." });
        return;
      }
      setFeedback({ type: "ok", text: "Analytics pixels and cookie consent settings saved." });
    } catch {
      setFeedback({ type: "err", text: "Network error while saving settings." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0E1726]">Analytics & Pixels</h1>
          <p className="mt-1 text-sm text-[#526075]">
            See scan counts, locations, devices, and tracking pixels for your dynamic QR codes.
          </p>
        </div>
        <a
          href="/api/v1/analytics/overview?format=csv"
          download="nuktaqr-analytics.csv"
          className="rounded-lg bg-[#0D6E6E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A5757]"
        >
          Export CSV report
        </a>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#E2E7EE] bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-[#526075]">Total Scans</p>
          <p className="mt-1 font-mono text-3xl font-bold text-[#0E1726]">
            {loading ? "..." : (data?.totalScans ?? 0).toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E7EE] bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-[#526075]">Unique Scanners</p>
          <p className="mt-1 font-mono text-3xl font-bold text-[#0E1726]">
            {loading ? "..." : (data?.uniqueScans ?? 0).toLocaleString()}
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <BarCard title="Top QR Codes" items={data?.byQr ?? []} />
        <BarCard title="Countries" items={data?.byCountry ?? []} />
        <BarCard title="Devices" items={data?.byDevice ?? []} />
        <BarCard title="Operating Systems" items={data?.byOs ?? []} />
        <BarCard title="Browsers" items={data?.byBrowser ?? []} />
      </div>

      <form
        onSubmit={savePixels}
        className="space-y-4 rounded-2xl border border-[#E2E7EE] bg-white p-6 shadow-sm"
      >
        <div>
          <h2 className="text-base font-semibold text-[#0E1726]">
            Retargeting Pixels & Cookie Consent
          </h2>
          <p className="mt-0.5 text-xs text-[#526075]">
            Add Google Analytics 4, Meta Pixel, or Google Tag Manager to hosted landing pages.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="ga4-id" className="mb-1 block text-xs font-medium text-[#526075]">
              GA4 Measurement ID
            </label>
            <input
              id="ga4-id"
              placeholder="G-XXXXXXXXXX"
              value={ga4}
              onChange={(e) => setGa4(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 font-mono text-xs focus:border-[#0D6E6E] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="meta-pixel-id" className="mb-1 block text-xs font-medium text-[#526075]">
              Meta Pixel ID
            </label>
            <input
              id="meta-pixel-id"
              placeholder="123456789012345"
              value={metaPixel}
              onChange={(e) => setMetaPixel(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 font-mono text-xs focus:border-[#0D6E6E] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="gtm-id" className="mb-1 block text-xs font-medium text-[#526075]">
              Google Tag Manager ID
            </label>
            <input
              id="gtm-id"
              placeholder="GTM-XXXXXXX"
              value={gtm}
              onChange={(e) => setGtm(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 font-mono text-xs focus:border-[#0D6E6E] focus:outline-none"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-[#0E1726]">
          <input
            type="checkbox"
            checked={cookieBanner}
            onChange={(e) => setCookieBanner(e.target.checked)}
            className="h-4 w-4 rounded border-[#E2E7EE] accent-[#0D6E6E]"
          />
          Show a cookie consent banner on hosted landing pages
        </label>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#0D6E6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A5757] disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save pixel settings"}
        </button>

        {feedback && (
          <p
            className={`rounded-lg border px-3 py-2 text-xs ${
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {feedback.text}
          </p>
        )}
      </form>
    </main>
  );
}
