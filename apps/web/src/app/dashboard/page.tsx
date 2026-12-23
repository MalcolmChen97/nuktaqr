"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface FolderRow {
  id: string;
  name: string;
}

interface QrRow {
  id: string;
  name: string;
  slug: string;
  mode: string;
  solutionType: string;
  targetUrl: string | null;
  passcodeHash: string | null;
  deletedAt: string | null;
  updatedAt: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [folders, setFolders] = useState<FolderRow[]>([]);
  const [qrList, setQrList] = useState<QrRow[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [showTrash, setShowTrash] = useState(false);
  const [search, setSearch] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [editingQr, setEditingQr] = useState<QrRow | null>(null);
  const [editTargetUrl, setEditTargetUrl] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const shortDomain = (process.env.NEXT_PUBLIC_SHORT_DOMAIN || "https://q.nzamuwe.com").replace(
    /\/+$/,
    ""
  );

  async function loadAll(folderId = selectedFolder, trash = showTrash, q = search) {
    setLoading(true);
    try {
      const meRes = await fetch("/api/v1/auth/me");
      if (meRes.status === 401) {
        router.push("/login");
        return;
      }

      const params = new URLSearchParams();
      if (folderId) params.set("folderId", folderId);
      if (trash) params.set("trashed", "true");
      if (q.trim()) params.set("search", q.trim());

      const [fRes, qRes] = await Promise.all([
        fetch("/api/v1/folders"),
        fetch(`/api/v1/qr?${params.toString()}`),
      ]);
      if (fRes.ok) {
        const fJson = await fRes.json();
        setFolders(fJson.data ?? []);
      }
      if (qRes.ok) {
        const qJson = await qRes.json();
        setQrList(qJson.data ?? []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createFolder(e: React.FormEvent) {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await fetch("/api/v1/folders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newFolderName.trim() }),
    });
    setNewFolderName("");
    await loadAll();
  }

  async function duplicateQr(id: string) {
    await fetch(`/api/v1/qr/${id}/duplicate`, { method: "POST" });
    await loadAll();
  }

  async function softDeleteOrRestore(qr: QrRow) {
    if (qr.deletedAt) {
      await fetch(`/api/v1/qr/${qr.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restore: true }),
      });
    } else {
      await fetch(`/api/v1/qr/${qr.id}`, { method: "DELETE" });
    }
    await loadAll();
  }

  async function saveDestinationEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingQr) return;
    await fetch(`/api/v1/qr/${editingQr.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetUrl: editTargetUrl }),
    });
    setEditingQr(null);
    await loadAll();
  }

  async function copyShortLink(qr: QrRow) {
    await navigator.clipboard.writeText(`${shortDomain}/${qr.slug}`);
    setCopiedId(qr.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0E1726]">
            {showTrash ? "Trash" : "QR codes"}
          </h1>
          <p className="mt-1 text-sm text-[#526075]">
            Edit destinations, organize folders, duplicate codes, and copy short links.
          </p>
        </div>
        <Link
          href="/"
          className="rounded-lg bg-[#0D6E6E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A5757]"
        >
          + Create QR code
        </Link>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E7EE] bg-white p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setSelectedFolder(null);
              setShowTrash(false);
              void loadAll(null, false, search);
            }}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              !selectedFolder && !showTrash
                ? "bg-[#0E1726] text-white"
                : "bg-[#F7F8FA] text-[#526075] hover:bg-slate-200/70"
            }`}
          >
            All active
          </button>
          {folders.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setSelectedFolder(f.id);
                setShowTrash(false);
                void loadAll(f.id, false, search);
              }}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                selectedFolder === f.id && !showTrash
                  ? "bg-[#0D6E6E] text-white"
                  : "bg-[#F7F8FA] text-[#526075] hover:bg-slate-200/70"
              }`}
            >
              {f.name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setShowTrash(true);
              void loadAll(null, true, search);
            }}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              showTrash
                ? "bg-red-600 text-white"
                : "bg-[#F7F8FA] text-[#526075] hover:bg-slate-200/70"
            }`}
          >
            Trash
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            placeholder="Search QR codes..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              void loadAll(selectedFolder, showTrash, e.target.value);
            }}
            className="w-48 rounded-lg border border-[#E2E7EE] px-3 py-1.5 text-xs focus:border-[#0D6E6E] focus:outline-none"
          />
          <form onSubmit={createFolder} className="flex gap-1.5">
            <input
              placeholder="New folder"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              className="w-32 rounded-lg border border-[#E2E7EE] px-2.5 py-1.5 text-xs focus:border-[#0D6E6E] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-2.5 py-1.5 text-xs font-medium text-[#0E1726] hover:bg-slate-200/70"
            >
              Add
            </button>
          </form>
        </div>
      </div>

      {/* QR List */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E7EE] bg-white">
        {loading ? (
          <div className="space-y-3 p-6">
            <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
          </div>
        ) : qrList.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-[#0E1726]">No QR codes here yet</p>
            <p className="mt-1 text-xs text-[#526075]">
              Create a dynamic QR code in the studio to start tracking scans.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-lg bg-[#0D6E6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A5757]"
            >
              Open studio
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E7EE]">
            {qrList.map((qr) => (
              <div
                key={qr.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-[#F7F8FA]/60"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#0E1726]">{qr.name}</span>
                    <span className="rounded-full bg-[#0D6E6E]/10 px-2 py-0.5 text-[11px] font-medium text-[#0D6E6E]">
                      {qr.solutionType}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-[#526075]">
                      {qr.mode}
                    </span>
                    {qr.passcodeHash && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        Passcode
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#526075]">
                    <a
                      href={`${shortDomain}/${qr.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-[#0D6E6E] hover:underline"
                    >
                      {shortDomain.replace(/^https?:\/\//, "")}/{qr.slug}
                    </a>
                    {qr.targetUrl && <span className="truncate max-w-xs">{qr.targetUrl}</span>}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => void copyShortLink(qr)}
                    className="rounded-lg border border-[#E2E7EE] bg-white px-2.5 py-1.5 font-medium text-[#0E1726] hover:bg-slate-50"
                  >
                    {copiedId === qr.id ? "Copied" : "Copy link"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingQr(qr);
                      setEditTargetUrl(qr.targetUrl ?? "");
                    }}
                    className="rounded-lg border border-[#E2E7EE] bg-white px-2.5 py-1.5 font-medium text-[#0E1726] hover:bg-slate-50"
                  >
                    Edit URL
                  </button>
                  <button
                    type="button"
                    onClick={() => void duplicateQr(qr.id)}
                    className="rounded-lg border border-[#E2E7EE] bg-white px-2.5 py-1.5 font-medium text-[#0E1726] hover:bg-slate-50"
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => void softDeleteOrRestore(qr)}
                    className="rounded-lg border border-red-200 bg-white px-2.5 py-1.5 font-medium text-red-700 hover:bg-red-50"
                  >
                    {qr.deletedAt ? "Restore" : "Trash"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Destination Modal */}
      {editingQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1726]/40 p-4">
          <form
            onSubmit={saveDestinationEdit}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[#E2E7EE] bg-white p-6 shadow-xl"
          >
            <h2 className="text-base font-semibold text-[#0E1726]">
              Update destination for {editingQr.name}
            </h2>
            <input
              type="url"
              required
              value={editTargetUrl}
              onChange={(e) => setEditTargetUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 text-sm focus:border-[#0D6E6E] focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingQr(null)}
                className="rounded-lg border border-[#E2E7EE] px-4 py-2 text-xs font-medium text-[#526075]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0D6E6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A5757]"
              >
                Save destination
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
