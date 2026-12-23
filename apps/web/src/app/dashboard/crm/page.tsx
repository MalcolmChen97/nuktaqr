"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface ContactRow {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  source: string;
  notes: string | null;
  createdAt: string;
}

interface SubmissionRow {
  id: string;
  qrName: string;
  solutionType: string;
  rating: number | null;
  answers: Record<string, unknown>;
  submittedAt: string;
}

export default function CrmPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [ticketCode, setTicketCode] = useState("");
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkInMsg, setCheckInMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    Promise.all([fetch("/api/v1/contacts"), fetch("/api/v1/submissions")])
      .then(async ([cRes, sRes]) => {
        if (cRes.status === 401 || sRes.status === 401) {
          router.push("/login");
          return;
        }
        if (cRes.ok) setContacts((await cRes.json()).data ?? []);
        if (sRes.ok) setSubmissions((await sRes.json()).data ?? []);
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function handleCheckIn(e: React.FormEvent) {
    e.preventDefault();
    setCheckingIn(true);
    setCheckInMsg(null);
    try {
      const res = await fetch("/api/v1/tickets/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketCode: ticketCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckInMsg({ type: "err", text: data.error ?? "Ticket validation failed." });
        return;
      }
      setCheckInMsg({
        type: "ok",
        text: `Checked in ${data.ticket.attendeeName} (${data.ticket.ticketCode})`,
      });
      setTicketCode("");
    } catch {
      setCheckInMsg({ type: "err", text: "Network error while validating ticket." });
    } finally {
      setCheckingIn(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0E1726]">Contacts & Forms</h1>
        <p className="mt-1 text-sm text-[#526075]">
          Review contact exchanges, form and feedback submissions, and event ticket check-ins.
        </p>
      </div>

      <section className="rounded-2xl border border-[#E2E7EE] bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-[#0E1726]">Event Ticket Check-In</h2>
        <p className="mt-0.5 text-xs text-[#526075]">
          Enter or scan an attendee ticket code to validate entry.
        </p>
        <form onSubmit={handleCheckIn} className="mt-3 flex flex-wrap gap-2">
          <label htmlFor="ticket-code-input" className="sr-only">
            Ticket code
          </label>
          <input
            id="ticket-code-input"
            required
            placeholder="TKT-A1B2C3D4"
            value={ticketCode}
            onChange={(e) => setTicketCode(e.target.value)}
            className="w-full max-w-xs rounded-lg border border-[#E2E7EE] px-3 py-2 font-mono text-sm focus:border-[#0D6E6E] focus:outline-none"
          />
          <button
            type="submit"
            disabled={checkingIn}
            className="rounded-lg bg-[#0D6E6E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A5757] disabled:opacity-50"
          >
            {checkingIn ? "Checking..." : "Validate & check in"}
          </button>
        </form>
        {checkInMsg && (
          <p
            className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
              checkInMsg.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {checkInMsg.text}
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-[#E2E7EE] bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-[#0E1726]">
          Contacts & Pet Alerts ({contacts.length})
        </h2>
        {loading ? (
          <div className="mt-4 h-16 animate-pulse rounded-xl bg-[#F7F8FA]" />
        ) : contacts.length === 0 ? (
          <p className="mt-2 text-xs text-[#526075]">
            No contacts yet. Turn on contact exchange on a digital business card, or extract a card with OCR.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-[#E2E7EE] text-sm">
            {contacts.map((c) => (
              <div key={c.id} className="py-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-[#0E1726]">{c.fullName}</strong>
                  <span className="rounded-full bg-[#0D6E6E]/10 px-2.5 py-0.5 text-xs font-medium text-[#0D6E6E]">
                    {c.source}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#526075]">
                  {[c.email, c.phone, c.notes].filter(Boolean).join(" · ") || "No extra details"}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[#E2E7EE] bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-[#0E1726]">
          Form & Feedback Responses ({submissions.length})
        </h2>
        {loading ? (
          <div className="mt-4 h-16 animate-pulse rounded-xl bg-[#F7F8FA]" />
        ) : submissions.length === 0 ? (
          <p className="mt-2 text-xs text-[#526075]">No form submissions recorded yet.</p>
        ) : (
          <div className="mt-3 divide-y divide-[#E2E7EE] text-sm">
            {submissions.map((s) => (
              <div key={s.id} className="py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-[#0E1726]">
                    {s.qrName}
                    {s.rating ? (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                        {s.rating} / 5
                      </span>
                    ) : null}
                  </p>
                  <span className="text-xs text-[#526075]">
                    {new Date(s.submittedAt).toLocaleDateString()}
                  </span>
                </div>
                <dl className="mt-2 grid gap-1.5 rounded-xl bg-[#F7F8FA] p-3 text-xs sm:grid-cols-2">
                  {Object.entries(s.answers ?? {}).map(([k, v]) => (
                    <div key={k}>
                      <dt className="font-medium text-[#526075]">{k}</dt>
                      <dd className="text-[#0E1726]">{String(v ?? "")}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
