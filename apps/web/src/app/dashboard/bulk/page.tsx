"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { QR_SOLUTIONS } from "@nuktaqr/solutions";

interface BatchRow {
  id: string;
  name: string;
  solutionType: string;
  status: string;
  totalRows: number;
  processedRows: number;
  createdAt: string;
}

const SAMPLE_CSV =
  "name,slug,firstName,lastName,title,organization,email\n" +
  "Alice Card,,Alice,Wanjiku,Designer,NuktaQR,alice@example.com\n" +
  "Bob Card,,Bob,Otieno,Engineer,NuktaQR,bob@example.com";

export default function BulkPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [batchName, setBatchName] = useState("");
  const [solutionType, setSolutionType] = useState("digital-business-card");
  const [csvText, setCsvText] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadBatches() {
    try {
      const res = await fetch("/api/v1/bulk");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (res.ok) setBatches((await res.json()).data ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadBatches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvText(await file.text());
    if (!batchName.trim()) {
      setBatchName(file.name.replace(/\.csv$/i, ""));
    }
  }

  async function runBulk(e: React.FormEvent) {
    e.preventDefault();
    if (!csvText.trim()) {
      setFeedback({ type: "err", text: "Upload a CSV file or paste CSV rows first." });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchName: batchName.trim() || "Untitled Batch",
          solutionType,
          csvText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error ?? "Bulk generation failed." });
        return;
      }
      setFeedback({
        type: "ok",
        text: `Created ${data.createdCount} dynamic QR codes in batch "${data.batch.name}".`,
      });
      setBatchName("");
      setCsvText("");
      await loadBatches();
    } catch {
      setFeedback({ type: "err", text: "Network error while generating batch." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0E1726]">Bulk & Print Sheets</h1>
        <p className="mt-1 text-sm text-[#526075]">
          Create dynamic QR codes from a CSV file and download A4 PDF print sheets.
        </p>
      </div>

      <form
        onSubmit={runBulk}
        className="space-y-4 rounded-2xl border border-[#E2E7EE] bg-white p-6 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="batch-name" className="mb-1 block text-xs font-medium text-[#526075]">
              Batch name
            </label>
            <input
              id="batch-name"
              required
              placeholder="e.g. Q4 Conference Badges"
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 text-sm focus:border-[#0D6E6E] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="batch-solution" className="mb-1 block text-xs font-medium text-[#526075]">
              Solution type
            </label>
            <select
              id="batch-solution"
              value={solutionType}
              onChange={(e) => setSolutionType(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 text-sm focus:border-[#0D6E6E] focus:outline-none"
            >
              {QR_SOLUTIONS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <a
            href={`/api/v1/bulk/template?solutionType=${solutionType}`}
            className="rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 font-medium text-[#0E1726] hover:bg-slate-50"
          >
            Download CSV template
          </a>
          <label className="cursor-pointer rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 font-medium text-[#0E1726] hover:bg-slate-50">
            Upload .csv file
            <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="hidden" />
          </label>
          <button
            type="button"
            onClick={() => {
              setSolutionType("digital-business-card");
              setBatchName("Sample Team Cards");
              setCsvText(SAMPLE_CSV);
            }}
            className="rounded-lg border border-[#E2E7EE] px-3 py-2 font-medium text-[#526075] hover:bg-slate-50 hover:text-[#0E1726]"
          >
            Load sample CSV
          </button>
        </div>

        <div>
          <label htmlFor="bulk-csv" className="mb-1 block text-xs font-medium text-[#526075]">
            CSV rows
          </label>
          <textarea
            id="bulk-csv"
            rows={6}
            placeholder="name,slug,firstName,lastName,title,organization,email"
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-lg border border-[#E2E7EE] p-3 font-mono text-xs focus:border-[#0D6E6E] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-[#0D6E6E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A5757] disabled:opacity-50"
        >
          {submitting ? "Generating batch..." : "Create bulk QR batch"}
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

      <section className="rounded-2xl border border-[#E2E7EE] bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-[#0E1726]">
          Completed batches ({batches.length})
        </h2>
        {loading ? (
          <div className="mt-4 h-16 animate-pulse rounded-xl bg-[#F7F8FA]" />
        ) : batches.length === 0 ? (
          <p className="mt-3 text-xs text-[#526075]">
            No bulk batches yet. Upload a CSV above to create codes and a print sheet.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-[#E2E7EE]">
            {batches.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-[#0E1726]">{b.name}</strong>
                    <span className="rounded-full bg-[#F7F8FA] px-2.5 py-0.5 text-xs font-medium text-[#526075]">
                      {b.solutionType}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#526075]">
                    {b.processedRows}/{b.totalRows} QR codes · Status: {b.status}
                  </p>
                </div>
                <a
                  href={`/api/v1/bulk/${b.id}/print-sheet?cols=3&rows=4`}
                  className="rounded-lg border border-[#E2E7EE] bg-white px-3 py-1.5 text-xs font-semibold text-[#0D6E6E] hover:bg-[#0D6E6E]/5"
                >
                  Download A4 print sheet (PDF)
                </a>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
