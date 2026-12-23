"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  QR_SOLUTIONS,
  getFieldsForSolution,
  buildDirectQrContent,
} from "@nuktaqr/solutions";
import { OUTER_SHAPES, type QrConfidenceReport } from "@nuktaqr/qr-engine";
import { StudioMobilePreview } from "./StudioMobilePreview";

const BODY_SHAPES = [
  { id: "square", label: "Square" },
  { id: "rounded", label: "Rounded" },
  { id: "dots", label: "Dots" },
  { id: "diamond", label: "Diamond" },
  { id: "classy", label: "Classy" },
  { id: "extra-rounded", label: "Extra Round" },
  { id: "star", label: "Star" },
  { id: "vertical-bars", label: "Bars" },
];

const EYE_FRAMES = [
  { id: "square", label: "Square" },
  { id: "rounded", label: "Rounded" },
  { id: "circle", label: "Circle" },
  { id: "leaf", label: "Leaf" },
  { id: "diamond", label: "Diamond" },
];

const EYE_BALLS = [
  { id: "square", label: "Square" },
  { id: "rounded", label: "Rounded" },
  { id: "circle", label: "Circle" },
  { id: "diamond", label: "Diamond" },
];

const FRAME_STYLES = [
  { id: "none", label: "None" },
  { id: "scan-me-bottom", label: "Bottom Banner" },
  { id: "scan-me-top", label: "Top Banner" },
  { id: "ribbon", label: "Ribbon" },
  { id: "pill", label: "Pill Badge" },
  { id: "bubble", label: "Bubble" },
  { id: "phone", label: "Phone" },
  { id: "3d-card", label: "3D Card" },
];

const COLOR_PRESETS = [
  { name: "Ink", fg: "#0E1726", bg: "#FFFFFF" },
  { name: "Teal", fg: "#0D6E6E", bg: "#FFFFFF" },
  { name: "Cobalt", fg: "#1D4ED8", bg: "#FFFFFF" },
  { name: "Forest", fg: "#166534", bg: "#FFFFFF" },
  { name: "Crimson", fg: "#991B1B", bg: "#FFFFFF" },
];

type StudioTab = "solution" | "content" | "design";
type ViewportMode = "qr" | "mobile";

const DRAFT_STORAGE_KEY = "nuktaqr:studio:draft:v1";

interface StudioSnapshot {
  name: string;
  solutionType: string;
  mode: "dynamic" | "static";
  payload: Record<string, unknown>;
  bodyShape: string;
  eyeFrameShape: string;
  eyeBallShape: string;
  outerShape: string;
  frameStyle: string;
  frameText: string;
  fgColor: string;
  fgGradEnd: string;
  bgColor: string;
  logoUrl: string;
  bgImageUrl: string;
  margin: number;
}

const DEFAULT_SNAPSHOT: StudioSnapshot = {
  name: "My Branded QR",
  solutionType: "digital-business-card",
  mode: "dynamic",
  payload: {
    firstName: "Prince",
    lastName: "Nzamuwe",
    title: "Creator",
    organization: "NuktaQR",
    website: "https://nzamuwe.com",
  },
  bodyShape: "rounded",
  eyeFrameShape: "rounded",
  eyeBallShape: "circle",
  outerShape: "none",
  frameStyle: "scan-me-bottom",
  frameText: "SCAN ME",
  fgColor: "#0E1726",
  fgGradEnd: "",
  bgColor: "#FFFFFF",
  logoUrl: "",
  bgImageUrl: "",
  margin: 4,
};


function hexToLuminance(hex: string): number {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function getContrastRatio(fg: string, bg: string): number {
  const l1 = hexToLuminance(fg);
  const l2 = hexToLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function QrStudioPreview() {
  const [activeTab, setActiveTab] = useState<StudioTab>("content");
  const [viewportMode, setViewportMode] = useState<ViewportMode>("qr");
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [solutionCategory, setSolutionCategory] = useState("all");

  const [snap, setSnap] = useState<StudioSnapshot>(DEFAULT_SNAPSHOT);
  const [past, setPast] = useState<StudioSnapshot[]>([]);
  const [future, setFuture] = useState<StudioSnapshot[]>([]);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);

  const [passcode, setPasscode] = useState("");
  const [pngResolution, setPngResolution] = useState(2048);
  const [cmykPrepress, setCmykPrepress] = useState(false);

  const [svgMarkup, setSvgMarkup] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<QrConfidenceReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  // Restore local draft on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StudioSnapshot>;
        setSnap((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // Ignore corrupt draft
    }
  }, []);

  // Auto-save draft locally
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(snap));
      setDraftSavedAt("Draft saved");
    } catch {
      // Ignore storage quota errors
    }
  }, [snap]);

  const updateSnap = useCallback(
    (updater: (prev: StudioSnapshot) => StudioSnapshot) => {
      setSnap((prev) => {
        const next = updater(prev);
        setPast((h) => [...h.slice(-29), prev]);
        setFuture([]);
        return next;
      });
    },
    []
  );

  const undo = useCallback(() => {
    setPast((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1]!;
      setSnap((curr) => {
        setFuture((f) => [curr, ...f.slice(0, 29)]);
        return previous;
      });
      return h.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0]!;
      setSnap((curr) => {
        setPast((h) => [...h.slice(-29), curr]);
        return next;
      });
      return f.slice(1);
    });
  }, []);

  // Cmd/Ctrl+Z and Cmd/Ctrl+Shift+Z shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo]);

  const categories = useMemo(() => {
    const set = new Set<string>(["all"]);
    for (const s of QR_SOLUTIONS) set.add(s.category);
    return Array.from(set);
  }, []);

  const filteredSolutions = useMemo(() => {
    if (solutionCategory === "all") return QR_SOLUTIONS;
    return QR_SOLUTIONS.filter((s) => s.category === solutionCategory);
  }, [solutionCategory]);

  const currentSolution = useMemo(
    () => QR_SOLUTIONS.find((s) => s.id === snap.solutionType) ?? QR_SOLUTIONS[0],
    [snap.solutionType]
  );

  const hasHostedPage = Boolean(currentSolution?.hasHostedPage);
  const instantContrast = useMemo(() => getContrastRatio(snap.fgColor, snap.bgColor), [snap.fgColor, snap.bgColor]);

  useEffect(() => {
    if (!hasHostedPage && viewportMode === "mobile") {
      setViewportMode("qr");
    }
  }, [hasHostedPage, viewportMode]);

  const fields = getFieldsForSolution(snap.solutionType);
  const directContent =
    buildDirectQrContent(snap.solutionType, snap.payload) ??
    String(snap.payload.targetUrl || "https://q.nzamuwe.com/demo");

  const designPayload = useMemo(
    () => ({
      bodyShape: snap.bodyShape,
      eyeFrameShape: snap.eyeFrameShape,
      eyeBallShape: snap.eyeBallShape,
      outerShape: snap.outerShape,
      frameStyle: snap.frameStyle,
      frameText: snap.frameText,
      foregroundColor: snap.fgColor,
      ...(snap.fgGradEnd ? { foregroundGradientEnd: snap.fgGradEnd } : {}),
      backgroundColor: snap.bgColor,
      margin: snap.margin,
      ...(snap.logoUrl ? { logoUrl: snap.logoUrl } : {}),
      ...(snap.bgImageUrl ? { backgroundImageUrl: snap.bgImageUrl } : {}),
    }),
    [snap]
  );

  const renderPreview = useCallback(async () => {
    setLoading(true);
    try {
      const [renderRes, analyzeRes] = await Promise.all([
        fetch("/api/v1/qr/render", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            data: directContent,
            format: "svg",
            design: designPayload,
          }),
        }),
        fetch("/api/v1/qr/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            data: directContent,
            design: designPayload,
          }),
        }),
      ]);
      if (renderRes.ok) {
        setSvgMarkup(await renderRes.text());
      }
      if (analyzeRes.ok) {
        const json = (await analyzeRes.json()) as { data?: QrConfidenceReport };
        if (json.data) setConfidence(json.data);
      }
    } finally {
      setLoading(false);
    }
  }, [directContent, designPayload]);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void renderPreview();
    }, 300);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [renderPreview]);

  async function handleLogoUpload(file: File | undefined) {
    if (!file) return;
    setUploadingLogo(true);
    setStatusMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/v1/assets", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({
          type: "error",
          text: res.status === 401 ? "Sign in first to upload assets." : (data.error ?? "Upload failed"),
        });
        return;
      }
      const url = data.data?.publicUrl || data.data?.url || data.url;
      if (url) {
        updateSnap((p) => ({ ...p, logoUrl: url }));
        setStatusMsg({ type: "ok", text: "Logo uploaded and applied." });
      }
    } finally {
      setUploadingLogo(false);
    }
  }

  async function downloadVector(format: "svg" | "pdf" | "eps" | "proof-sheet") {
    const prepress =
      format === "pdf" && cmykPrepress
        ? { colorSpace: "cmyk" as const, bleedMm: 3, cropMarks: true }
        : undefined;

    const res = await fetch("/api/v1/qr/render", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: directContent, format, design: designPayload, prepress }),
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slugName = snap.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "nuktaqr";
    const ext = format === "proof-sheet" ? "proof-sheet.pdf" : format;
    a.href = url;
    a.download = `${slugName}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function downloadHighResPng() {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = pngResolution;
      canvas.height = Math.round((img.height / img.width) * pngResolution) || pngResolution;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = snap.bgColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = pngUrl;
        a.download = `${snap.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "nuktaqr"}-${pngResolution}px.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  async function saveToWorkspace() {
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/v1/qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: snap.name,
          mode: snap.mode,
          solutionType: snap.solutionType,
          targetUrl: typeof snap.payload.targetUrl === "string" ? snap.payload.targetUrl : undefined,
          payload: snap.payload,
          designConfig: designPayload,
          passcode: passcode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({
          type: "error",
          text: res.status === 401 ? "Sign in first to save QR codes to your dashboard." : (data.error ?? "Save failed"),
        });
        return;
      }
      const slug = data.data?.slug;
      const shortDomain = process.env.NEXT_PUBLIC_SHORT_DOMAIN || "https://q.nzamuwe.com";
      setStatusMsg({
        type: "ok",
        text: `Saved. Short link: ${shortDomain.replace(/\/+$/, "")}/${slug}`,
      });
    } finally {
      setSaving(false);
    }
  }

  const gradeBadgeStyle =
    confidence?.grade === "risky"
      ? "border-red-200 bg-red-50 text-red-700"
      : confidence?.grade === "caution"
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : "border-emerald-200 bg-emerald-50 text-emerald-800";

  const previewCardContent = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {hasHostedPage ? (
          <div className="inline-flex rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewportMode("qr")}
              className={`rounded-md px-2.5 py-1 font-semibold ${
                viewportMode === "qr" ? "bg-[#0E1726] text-white" : "text-[#475569]"
              }`}
            >
              QR Code
            </button>
            <button
              type="button"
              onClick={() => setViewportMode("mobile")}
              className={`rounded-md px-2.5 py-1 font-semibold ${
                viewportMode === "mobile" ? "bg-[#0E1726] text-white" : "text-[#475569]"
              }`}
            >
              Mobile Page
            </button>
          </div>
        ) : (
          <span className="text-sm font-semibold text-[#0E1726]">Live preview</span>
        )}

        <div className="flex items-center gap-2">
          {confidence && (
            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${gradeBadgeStyle}`}>
              {confidence.grade === "safe" ? "Scan safe" : confidence.grade}
            </span>
          )}
          <span className="text-xs text-[#475569]">
            {loading ? "Syncing..." : "Live"}
          </span>
        </div>
      </div>

      <div className="studio-stage mt-3 flex min-h-[260px] items-center justify-center rounded-xl border border-[#E2E7EE] p-5">
        {viewportMode === "mobile" && hasHostedPage ? (
          <StudioMobilePreview
            name={snap.name}
            solutionType={snap.solutionType}
            payload={snap.payload}
          />
        ) : svgMarkup ? (
          <div
            className="w-56 max-w-full rounded-xl bg-white p-3 shadow-sm sm:w-64 [&>svg]:h-auto [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: svgMarkup }}
          />
        ) : (
          <div className="h-52 w-52 animate-pulse rounded-xl bg-slate-200" />
        )}
      </div>

      {/* Scan Confidence & Print Readiness Meter */}
      {confidence && (
        <div className="mt-3 rounded-xl border border-[#E2E7EE] bg-[#F7F8FA] p-3 text-xs">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <span className="block text-[10px] uppercase text-[#526075]">Contrast</span>
              <strong className="font-mono text-[#0E1726]">{confidence.contrastRatio}:1</strong>
            </div>
            <div>
              <span className="block text-[10px] uppercase text-[#526075]">ECC Left</span>
              <strong className="font-mono text-[#0E1726]">
                {confidence.effectiveEcl} · {confidence.eccMarginRemainingPct}%
              </strong>
            </div>
            <div>
              <span className="block text-[10px] uppercase text-[#526075]">Min Print</span>
              <strong className="font-mono text-[#0E1726]">{confidence.minSafePrintMm}mm</strong>
            </div>
          </div>
          {confidence.warnings.length > 0 && (
            <ul className="mt-2 space-y-1 border-t border-[#E2E7EE] pt-2 text-[11px] text-amber-900">
              {confidence.warnings.map((w, i) => (
                <li key={i}>• {w}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-col gap-2">
        <button
          type="button"
          onClick={saveToWorkspace}
          disabled={saving}
          className="w-full rounded-lg bg-[#0D6E6E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A5757] disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save QR code"}
        </button>

        {statusMsg && (
          <p
            className={`rounded-lg px-3 py-2 text-xs ${
              statusMsg.type === "ok"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {statusMsg.text}
          </p>
        )}
      </div>

      <div className="mt-4 space-y-3 border-t border-[#E2E7EE] pt-4">
        <div className="flex items-center justify-between text-xs text-[#475569]">
          <label htmlFor="export-res-select">PNG resolution</label>
          <select
            id="export-res-select"
            value={pngResolution}
            onChange={(e) => setPngResolution(Number(e.target.value))}
            className="rounded-lg border border-[#E2E7EE] bg-white px-2.5 py-1.5 font-mono text-xs text-[#0E1726]"
          >
            <option value={512}>512 × 512</option>
            <option value={1024}>1024 × 1024</option>
            <option value={2048}>2048 × 2048</option>
            <option value={4096}>4096 × 4096 (Print)</option>
          </select>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-[#0E1726]">
          <input
            type="checkbox"
            checked={cmykPrepress}
            onChange={(e) => setCmykPrepress(e.target.checked)}
            className="h-3.5 w-3.5 accent-[#0D6E6E]"
          />
          <span>PDF prepress: CMYK, 3 mm bleed, and crop marks</span>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={downloadHighResPng}
            className="rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 text-xs font-semibold text-[#0E1726] hover:bg-[#F7F8FA]"
          >
            Download PNG
          </button>
          <button
            type="button"
            onClick={() => downloadVector("svg")}
            className="rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 text-xs font-semibold text-[#0E1726] hover:bg-[#F7F8FA]"
          >
            SVG 1.1 (Print)
          </button>
          <button
            type="button"
            onClick={() => downloadVector("pdf")}
            className="rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 text-xs font-semibold text-[#0E1726] hover:bg-[#F7F8FA]"
          >
            {cmykPrepress ? "CMYK PDF" : "Download PDF"}
          </button>
          <button
            type="button"
            onClick={() => downloadVector("eps")}
            className="rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 text-xs font-semibold text-[#0E1726] hover:bg-[#F7F8FA]"
          >
            Download EPS
          </button>
        </div>

        <button
          type="button"
          onClick={() => downloadVector("proof-sheet")}
          className="w-full rounded-lg border border-dashed border-[#0D6E6E]/40 bg-[#0D6E6E]/5 px-3 py-2 text-xs font-semibold text-[#0D6E6E] hover:bg-[#0D6E6E]/10"
        >
          Print Calibration Proof Sheet (15 / 20 / 30 / 50mm A4)
        </button>
      </div>
    </>
  );

  return (
    <div className="pb-24 lg:pb-0">
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Focused Tabbed Studio */}
        <div className="space-y-4 lg:col-span-7">
          {/* Active Solution Summary + Undo/Redo + Mode Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E2E7EE] bg-white px-4 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-xs text-[#475569]">Selected solution</p>
                {draftSavedAt && (
                  <span className="text-[11px] text-[#0D6E6E]">· {draftSavedAt}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("solution")}
                className="flex items-center gap-1.5 text-sm font-semibold text-[#0E1726] hover:text-[#0D6E6E]"
              >
                <span className="truncate">{currentSolution?.name ?? snap.solutionType}</span>
                <span className="text-xs font-medium text-[#0D6E6E]">Change</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-[#E2E7EE] bg-white p-0.5 text-xs">
                <button
                  type="button"
                  onClick={undo}
                  disabled={past.length === 0}
                  title="Undo (Ctrl+Z)"
                  className="rounded px-2 py-1 font-medium text-[#0E1726] hover:bg-[#F7F8FA] disabled:opacity-35"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={redo}
                  disabled={future.length === 0}
                  title="Redo (Ctrl+Shift+Z)"
                  className="rounded px-2 py-1 font-medium text-[#0E1726] hover:bg-[#F7F8FA] disabled:opacity-35"
                >
                  Redo
                </button>
              </div>

              <div className="inline-flex rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => updateSnap((p) => ({ ...p, mode: "dynamic" }))}
                  aria-pressed={snap.mode === "dynamic"}
                  className={`rounded-md px-3 py-1.5 font-medium ${
                    snap.mode === "dynamic" ? "bg-[#0D6E6E] text-white" : "text-[#475569]"
                  }`}
                >
                  Dynamic
                </button>
                <button
                  type="button"
                  onClick={() => updateSnap((p) => ({ ...p, mode: "static" }))}
                  aria-pressed={snap.mode === "static"}
                  className={`rounded-md px-3 py-1.5 font-medium ${
                    snap.mode === "static" ? "bg-[#0D6E6E] text-white" : "text-[#475569]"
                  }`}
                >
                  Static
                </button>
              </div>
            </div>
          </div>

          {/* 3-Step Tab Bar */}
          <div
            role="tablist"
            aria-label="QR studio steps"
            className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#E2E7EE] bg-white p-1.5"
          >
            {(
              [
                { id: "solution", label: "1. Solution" },
                { id: "content", label: "2. Content" },
                { id: "design", label: "3. Design" },
              ] as const
            ).map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                    selected
                      ? "bg-[#0E1726] text-white"
                      : "text-[#475569] hover:bg-[#F7F8FA] hover:text-[#0E1726]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Tab 1: Solution Picker */}
          {activeTab === "solution" && (
            <section className="rounded-2xl border border-[#E2E7EE] bg-white p-4 sm:p-5">
              <div className="flex gap-1.5 overflow-x-auto pb-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSolutionCategory(cat)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                      solutionCategory === cat
                        ? "bg-[#0E1726] text-white"
                        : "bg-[#F7F8FA] text-[#475569] hover:bg-slate-200/70"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {filteredSolutions.map((sol) => {
                  const selected = sol.id === snap.solutionType;
                  return (
                    <button
                      key={sol.id}
                      type="button"
                      onClick={() => {
                        updateSnap((p) => ({ ...p, solutionType: sol.id }));
                        setActiveTab("content");
                      }}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs transition-colors ${
                        selected
                          ? "border-[#0D6E6E] bg-[#0D6E6E]/10 font-semibold text-[#0D6E6E]"
                          : "border-[#E2E7EE] bg-white text-[#0E1726] hover:border-slate-300 hover:bg-[#F7F8FA]"
                      }`}
                    >
                      <span className="block truncate">{sol.name}</span>
                      <span className="mt-0.5 block truncate text-[11px] font-normal capitalize text-[#475569]">
                        {sol.category}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Tab 2: Content Fields */}
          {activeTab === "content" && (
            <section className="rounded-2xl border border-[#E2E7EE] bg-white p-4 sm:p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="qr-name-input" className="mb-1 block text-xs font-medium text-[#475569]">
                    QR code name
                  </label>
                  <input
                    id="qr-name-input"
                    value={snap.name}
                    onChange={(e) => updateSnap((p) => ({ ...p, name: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 text-sm focus:border-[#0D6E6E] focus:outline-none"
                  />
                </div>

                {fields.map((field) => {
                  const fieldId = `field-${field.key}`;
                  if (field.type === "checkbox") {
                    const checked = Boolean(snap.payload[field.key]);
                    return (
                      <label
                        key={field.key}
                        htmlFor={fieldId}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-3 py-2.5 text-xs font-medium text-[#0E1726] sm:col-span-2"
                      >
                        <input
                          id={fieldId}
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            updateSnap((p) => ({
                              ...p,
                              payload: { ...p.payload, [field.key]: e.target.checked },
                            }))
                          }
                          className="h-4 w-4 rounded border-slate-300 accent-[#0D6E6E]"
                        />
                        <span>{field.label}</span>
                      </label>
                    );
                  }
                  const val = String(snap.payload[field.key] ?? "");
                  return (
                    <div key={field.key} className={field.type === "textarea" ? "sm:col-span-2" : ""}>
                      <label htmlFor={fieldId} className="mb-1 block text-xs font-medium text-[#475569]">
                        {field.label}
                      </label>
                      {field.type === "textarea" ? (
                        <textarea
                          id={fieldId}
                          rows={2}
                          placeholder={field.placeholder}
                          value={val}
                          onChange={(e) =>
                            updateSnap((p) => ({
                              ...p,
                              payload: { ...p.payload, [field.key]: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 text-sm focus:border-[#0D6E6E] focus:outline-none"
                        />
                      ) : field.type === "select" && field.options ? (
                        <select
                          id={fieldId}
                          value={val || field.options[0]}
                          onChange={(e) =>
                            updateSnap((p) => ({
                              ...p,
                              payload: { ...p.payload, [field.key]: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 text-sm focus:border-[#0D6E6E] focus:outline-none"
                        >
                          {field.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={fieldId}
                          type={field.type === "number" ? "number" : "text"}
                          placeholder={field.placeholder}
                          value={val}
                          onChange={(e) =>
                            updateSnap((p) => ({
                              ...p,
                              payload: { ...p.payload, [field.key]: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 text-sm focus:border-[#0D6E6E] focus:outline-none"
                        />
                      )}
                    </div>
                  );
                })}

                <div className="sm:col-span-2">
                  <label htmlFor="qr-passcode-input" className="mb-1 block text-xs font-medium text-[#475569]">
                    Passcode lock (optional)
                  </label>
                  <input
                    id="qr-passcode-input"
                    type="password"
                    placeholder="Leave blank for public access"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    className="w-full rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 text-sm focus:border-[#0D6E6E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTab("design")}
                  className="rounded-lg bg-[#0E1726] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Next: Customize design
                </button>
              </div>
            </section>
          )}

          {/* Tab 3: Design & Branding */}
          {activeTab === "design" && (
            <section className="space-y-4 rounded-2xl border border-[#E2E7EE] bg-white p-4 sm:p-5">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-[#475569]">Color presets</span>
                  <span className="font-mono text-[11px] text-[#475569]">
                    Contrast {(confidence?.contrastRatio ?? Number(instantContrast.toFixed(1)))}:1
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() =>
                        updateSnap((p) => ({
                          ...p,
                          fgColor: preset.fg,
                          bgColor: preset.bg,
                          fgGradEnd: "",
                        }))
                      }
                      className="flex items-center gap-1.5 rounded-full border border-[#E2E7EE] bg-white px-3 py-1.5 text-xs font-medium text-[#0E1726] hover:border-slate-300"
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/10"
                        style={{ backgroundColor: preset.fg }}
                      />
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <label className="block text-xs font-medium text-[#475569]">
                  Foreground
                  <input
                    aria-label="Foreground color"
                    type="color"
                    value={snap.fgColor}
                    onChange={(e) => updateSnap((p) => ({ ...p, fgColor: e.target.value }))}
                    className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-[#E2E7EE]"
                  />
                </label>
                <label className="block text-xs font-medium text-[#475569]">
                  Gradient end
                  <input
                    aria-label="Gradient end color"
                    type="color"
                    value={snap.fgGradEnd || snap.fgColor}
                    onChange={(e) => updateSnap((p) => ({ ...p, fgGradEnd: e.target.value }))}
                    className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-[#E2E7EE]"
                  />
                </label>
                <label className="block text-xs font-medium text-[#475569]">
                  Background
                  <input
                    aria-label="Background color"
                    type="color"
                    value={snap.bgColor}
                    onChange={(e) => updateSnap((p) => ({ ...p, bgColor: e.target.value }))}
                    className="mt-1 h-10 w-full cursor-pointer rounded-lg border border-[#E2E7EE]"
                  />
                </label>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-[#475569]">Dot pattern</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {BODY_SHAPES.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => updateSnap((p) => ({ ...p, bodyShape: b.id }))}
                      className={`rounded-lg border px-2 py-2 text-xs font-medium ${
                        snap.bodyShape === b.id
                          ? "border-[#0D6E6E] bg-[#0D6E6E]/10 text-[#0D6E6E]"
                          : "border-[#E2E7EE] bg-white text-[#475569] hover:bg-slate-50"
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[#475569]">Corner eye frame</span>
                  <div className="flex flex-wrap gap-1.5">
                    {EYE_FRAMES.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => updateSnap((p) => ({ ...p, eyeFrameShape: e.id }))}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                          snap.eyeFrameShape === e.id
                            ? "border-[#0D6E6E] bg-[#0D6E6E]/10 text-[#0D6E6E]"
                            : "border-[#E2E7EE] bg-white text-[#475569]"
                        }`}
                      >
                        {e.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[#475569]">Corner eye center</span>
                  <div className="flex flex-wrap gap-1.5">
                    {EYE_BALLS.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => updateSnap((p) => ({ ...p, eyeBallShape: e.id }))}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                          snap.eyeBallShape === e.id
                            ? "border-[#0D6E6E] bg-[#0D6E6E]/10 text-[#0D6E6E]"
                            : "border-[#E2E7EE] bg-white text-[#475569]"
                        }`}
                      >
                        {e.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="outer-shape-select" className="mb-1 block text-xs font-medium text-[#475569]">
                    Outer shape
                  </label>
                  <select
                    id="outer-shape-select"
                    value={snap.outerShape}
                    onChange={(e) => updateSnap((p) => ({ ...p, outerShape: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E7EE] bg-white px-2.5 py-2 text-xs"
                  >
                    {OUTER_SHAPES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="frame-style-select" className="mb-1 block text-xs font-medium text-[#475569]">
                    Sticker frame
                  </label>
                  <select
                    id="frame-style-select"
                    value={snap.frameStyle}
                    onChange={(e) => updateSnap((p) => ({ ...p, frameStyle: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E7EE] bg-white px-2.5 py-2 text-xs"
                  >
                    {FRAME_STYLES.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="frame-label-input" className="mb-1 block text-xs font-medium text-[#475569]">
                    Frame label
                  </label>
                  <input
                    id="frame-label-input"
                    value={snap.frameText}
                    onChange={(e) => updateSnap((p) => ({ ...p, frameText: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E7EE] bg-white px-2.5 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-[#475569]">
                  <label htmlFor="quiet-zone-range">ISO quiet zone margin</label>
                  <span className="font-mono">{snap.margin} modules {snap.margin < 4 ? "(Risky)" : "(ISO Safe)"}</span>
                </div>
                <input
                  id="quiet-zone-range"
                  type="range"
                  min={1}
                  max={8}
                  value={snap.margin}
                  onChange={(e) => updateSnap((p) => ({ ...p, margin: Number(e.target.value) }))}
                  className="mt-1 w-full accent-[#0D6E6E]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="logo-url-input" className="mb-1 block text-xs font-medium text-[#475569]">
                    Center logo (URL or upload)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      id="logo-url-input"
                      placeholder="https://..."
                      value={snap.logoUrl}
                      onChange={(e) => updateSnap((p) => ({ ...p, logoUrl: e.target.value }))}
                      className="min-w-0 flex-1 rounded-lg border border-[#E2E7EE] px-2.5 py-1.5 text-xs"
                    />
                    <label className="cursor-pointer rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-3 py-1.5 text-xs font-medium text-[#0E1726] hover:bg-slate-200/70">
                      {uploadingLogo ? "..." : "Upload"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => void handleLogoUpload(e.target.files?.[0])}
                      />
                    </label>
                  </div>
                </div>
                <div>
                  <label htmlFor="bg-image-input" className="mb-1 block text-xs font-medium text-[#475569]">
                    Background image URL
                  </label>
                  <input
                    id="bg-image-input"
                    placeholder="https://..."
                    value={snap.bgImageUrl}
                    onChange={(e) => updateSnap((p) => ({ ...p, bgImageUrl: e.target.value }))}
                    className="w-full rounded-lg border border-[#E2E7EE] px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Desktop Sticky Preview Stage */}
        <aside className="hidden rounded-2xl border border-[#E2E7EE] bg-white p-5 lg:sticky lg:top-20 lg:col-span-5 lg:block">
          {previewCardContent}
        </aside>
      </div>

      {/* Mobile Fixed Thumb-Zone Preview Dock */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E7EE] bg-white/95 px-4 py-2.5 shadow-[0_-4px_16px_rgba(14,23,38,0.08)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <button
            type="button"
            onClick={() => setMobilePreviewOpen(true)}
            aria-label="Open full QR code preview and downloads"
            className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E2E7EE] bg-white p-1"
          >
            {svgMarkup ? (
              <div
                className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
              />
            ) : (
              <div className="h-full w-full animate-pulse rounded bg-slate-200" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobilePreviewOpen(true)}
            className="flex-1 rounded-lg border border-[#E2E7EE] bg-[#F7F8FA] px-3 py-2.5 text-left"
          >
            <span className="block text-xs font-semibold text-[#0E1726]">
              Preview & Export {confidence ? `· ${confidence.grade === "safe" ? "Safe" : confidence.grade}` : ""}
            </span>
            <span className="block text-[11px] text-[#475569]">
              {loading ? "Updating QR..." : "PNG, SVG 1.1, CMYK PDF, Proof"}
            </span>
          </button>

          <button
            type="button"
            onClick={saveToWorkspace}
            disabled={saving}
            className="shrink-0 rounded-lg bg-[#0D6E6E] px-4 py-3 text-xs font-semibold text-white hover:bg-[#0A5757] disabled:opacity-50"
          >
            {saving ? "..." : "Save"}
          </button>
        </div>
      </div>

      {/* Mobile Full Preview & Export Bottom Sheet */}
      {mobilePreviewOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center lg:hidden">
          <div
            className="fixed inset-0 bg-[#0E1726]/50"
            onClick={() => setMobilePreviewOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="QR Code Preview and Export"
            className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-medium text-[#475569]">{snap.name}</span>
              <button
                type="button"
                onClick={() => setMobilePreviewOpen(false)}
                className="rounded-lg border border-[#E2E7EE] px-3 py-1 text-xs font-semibold text-[#0E1726]"
              >
                Done
              </button>
            </div>
            {previewCardContent}
          </div>
        </div>
      )}
    </div>
  );
}
