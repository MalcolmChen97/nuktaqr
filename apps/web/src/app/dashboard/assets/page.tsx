"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface AssetRow {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  publicUrl: string;
}

export default function AssetsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<AssetRow[]>([]);
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function loadAssets() {
    try {
      const res = await fetch("/api/v1/assets");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (res.ok) setItems((await res.json()).data ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAssets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      let uploaded = false;
      const mimeType = file.type || "application/octet-stream";

      // Try direct-to-R2 presigned PUT first (bypasses Vercel's 4.5 MB serverless body limit)
      const presignRes = await fetch("/api/v1/assets/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: file.name, mimeType, sizeBytes: file.size }),
      });

      if (presignRes.ok) {
        const { data: signed } = await presignRes.json();
        const putRes = await fetch(signed.uploadUrl, {
          method: "PUT",
          body: file,
        }).catch(() => null);

        if (putRes && putRes.ok) {
          const regRes = await fetch("/api/v1/assets", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fileName: file.name,
              mimeType,
              sizeBytes: file.size,
              storageKey: signed.storageKey,
              publicUrl: signed.publicUrl,
            }),
          });
          if (regRes.ok) {
            setFeedback({ type: "ok", text: `Uploaded ${file.name}` });
            uploaded = true;
          }
        }
      }

      if (!uploaded) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/v1/assets", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) {
          setFeedback({ type: "err", text: `Upload failed: ${data.error ?? "Unknown error"}` });
          return;
        }
        setFeedback({ type: "ok", text: `Uploaded ${data.data.fileName}` });
      }

      await loadAssets();
    } catch {
      setFeedback({ type: "err", text: "Network error during upload." });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function deleteAsset(id: string) {
    setFeedback(null);
    const res = await fetch(`/api/v1/assets/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setFeedback({ type: "err", text: "Could not delete asset." });
      return;
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  async function copyUrl(asset: AssetRow) {
    try {
      await navigator.clipboard.writeText(asset.publicUrl);
      setCopiedId(asset.id);
      setTimeout(() => setCopiedId((prev) => (prev === asset.id ? null : prev)), 1800);
    } catch {
      setFeedback({ type: "err", text: "Clipboard copy failed. Open the URL directly instead." });
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0E1726]">Asset Manager</h1>
          <p className="mt-1 text-sm text-[#526075]">
            Upload logos, PDFs, and background images up to 15 MB for use in the studio.
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center rounded-lg bg-[#0D6E6E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A5757]">
          {uploading ? "Uploading..." : "Upload file"}
          <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} />
        </label>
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

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-2xl border border-[#E2E7EE] bg-white" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E2E7EE] bg-white p-10 text-center">
          <p className="text-sm font-semibold text-[#0E1726]">No assets uploaded yet</p>
          <p className="mt-1 text-xs text-[#526075]">
            Upload a logo or PDF to reuse its public URL on your QR codes.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((a) => {
            const isImg = a.mimeType.startsWith("image/");
            return (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2E7EE] bg-white p-4 shadow-sm"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {isImg ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={a.publicUrl}
                      alt={a.fileName}
                      className="h-12 w-12 shrink-0 rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] font-mono text-[10px] font-semibold uppercase text-[#526075]">
                      FILE
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0E1726]">{a.fileName}</p>
                    <p className="truncate text-xs text-[#526075]">
                      {a.mimeType} · {(a.sizeBytes / 1024).toFixed(1)} KB
                    </p>
                    <div className="mt-1 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => copyUrl(a)}
                        className="text-xs font-medium text-[#0D6E6E] hover:underline"
                      >
                        {copiedId === a.id ? "Copied URL" : "Copy URL"}
                      </button>
                      <a
                        href={a.publicUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#526075] hover:text-[#0E1726] hover:underline"
                      >
                        Open
                      </a>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteAsset(a.id)}
                  className="shrink-0 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
