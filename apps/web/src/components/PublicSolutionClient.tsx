"use client";

import { useState } from "react";
import Link from "next/link";
import { parseHideNuktaBranding } from "@nuktaqr/solutions";
import { interpretWalletApiResult } from "@/lib/google-wallet-save";

interface Props {
  slug: string;
  name: string;
  solutionType: string;
  payload: Record<string, unknown>;
  passcodeLocked: boolean;
}

function parsePipeLines(raw: unknown): Array<string[]> {
  return String(raw ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split("|").map((p) => p.trim()));
}

function PublicCardFooter() {
  const linkClass =
    "rounded-sm text-[#526075] underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D6E6E] dark:text-slate-300 dark:focus-visible:outline-teal-300";

  return (
    <footer className="px-4 py-6 text-center text-xs text-[#526075] dark:text-slate-300">
      <Link href="/" className={linkClass}>
        Made with NuktaQR
      </Link>
      <span className="px-2" aria-hidden="true">
        ·
      </span>
      <Link href="/register" className={linkClass}>
        Create yours
      </Link>
    </footer>
  );
}

function PublicSolutionPageBody({
  slug,
  name,
  solutionType,
  payload,
  passcodeLocked,
}: Props) {
  const [unlocked, setUnlocked] = useState(!passcodeLocked);
  const [passcode, setPasscode] = useState("");
  const [lockError, setLockError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Contact Exchange modal state
  const [showExchange, setShowExchange] = useState(false);
  const [exName, setExName] = useState("");
  const [exEmail, setExEmail] = useState("");
  const [exPhone, setExPhone] = useState("");
  const [exNotes, setExNotes] = useState("");
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Form & Feedback state
  const [rating, setRating] = useState(5);
  const [formAnswers, setFormAnswers] = useState<Record<string, string>>({});

  // Wallet state
  const [walletBusy, setWalletBusy] = useState<"google" | "apple" | null>(null);
  const [walletStatus, setWalletStatus] = useState<string | null>(null);
  const [walletSaveUrl, setWalletSaveUrl] = useState<string | null>(null);

  const str = (k: string) => String(payload[k] ?? "").trim();

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setLockError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/public/${slug}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      if (!res.ok) {
        setLockError("Incorrect passcode.");
        return;
      }
      setUnlocked(true);
    } catch {
      setLockError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!unlocked) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center bg-[#F7F8FA] px-4 dark:bg-[#0E1726]">
        <form
          onSubmit={handleUnlock}
          className="space-y-4 rounded-2xl border border-[#E2E7EE] bg-white p-7 shadow-sm"
        >
          <h1 className="text-xl font-bold text-[#0E1726]">Passcode Protected</h1>
          <p className="text-xs text-[#526075]">Enter the passcode to view {name}.</p>
          <input
            type="password"
            required
            placeholder="Enter passcode"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 text-sm focus:border-[#0D6E6E] focus:outline-none"
          />
          {lockError && <p className="text-xs text-red-700">{lockError}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#0D6E6E] py-2.5 text-sm font-semibold text-white hover:bg-[#0A5757] disabled:opacity-50"
          >
            {submitting ? "Unlocking..." : "Unlock page"}
          </button>
        </form>
      </main>
    );
  }

  async function submitContactExchange(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/v1/public/${slug}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: exName,
          email: exEmail,
          phone: exPhone,
          notes: exNotes,
        }),
      });
      if (!res.ok) {
        setStatusMsg({ type: "err", text: "Could not share contact details. Please try again." });
        return;
      }
      setShowExchange(false);
      setStatusMsg({ type: "ok", text: "Contact details sent." });
      setExName("");
      setExEmail("");
      setExPhone("");
      setExNotes("");
    } catch {
      setStatusMsg({ type: "err", text: "Network error while sharing contact." });
    } finally {
      setSubmitting(false);
    }
  }

  async function requestWallet(provider: "google" | "apple") {
    setWalletBusy(provider);
    setWalletStatus(null);
    setWalletSaveUrl(null);
    try {
      const res = await fetch("/api/v1/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          serialNumber: `nukta-${slug}`,
          fullName: [str("firstName"), str("lastName")].filter(Boolean).join(" ") || name,
          jobTitle: str("title") || undefined,
          company: str("organization") || undefined,
          qrUrl: window.location.href,
        }),
      });
      const data = await res.json();
      const outcome = interpretWalletApiResult(provider, res.ok, data);
      if (outcome.saveUrl) {
        setWalletSaveUrl(outcome.saveUrl);
        window.open(outcome.saveUrl, "_blank", "noopener,noreferrer");
      }
      setWalletStatus(outcome.status);
    } catch {
      setWalletStatus("Network error while preparing wallet pass.");
    } finally {
      setWalletBusy(null);
    }
  }

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/v1/public/${slug}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: formAnswers,
          rating: solutionType === "feedback" ? rating : undefined,
        }),
      });
      if (!res.ok) {
        setStatusMsg({ type: "err", text: "Could not submit your response. Please try again." });
        return;
      }
      setStatusMsg({ type: "ok", text: "Your response was recorded." });
      if (solutionType === "feedback" && rating >= 4 && str("googleReviewUrl")) {
        window.open(str("googleReviewUrl"), "_blank", "noopener,noreferrer");
      }
    } catch {
      setStatusMsg({ type: "err", text: "Network error while submitting form." });
    } finally {
      setSubmitting(false);
    }
  }

  async function sendPetAlert(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/v1/public/${slug}/pet-alert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          finderName: exName,
          finderPhone: exPhone,
          locationNote: exNotes,
        }),
      });
      if (!res.ok) {
        setStatusMsg({ type: "err", text: "Could not send alert. Please call the owner directly." });
        return;
      }
      setStatusMsg({ type: "ok", text: "Owner alert sent." });
      setExName("");
      setExPhone("");
      setExNotes("");
    } catch {
      setStatusMsg({ type: "err", text: "Network error while sending alert." });
    } finally {
      setSubmitting(false);
    }
  }

  // --- 1. Digital Business Card ---
  if (solutionType === "digital-business-card") {
    const fullName = [str("firstName"), str("lastName")].filter(Boolean).join(" ") || name;
    const initials = fullName
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("");

    return (
      <main className="flex-1 bg-[#F7F8FA] dark:bg-[#0E1726] px-4 py-10">
        <div className="mx-auto max-w-md overflow-hidden rounded-3xl border border-[#E2E7EE] bg-white shadow-sm">
          <div className="bg-[#0E1726] px-6 py-8 text-center text-white">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#0D6E6E] text-2xl font-bold text-white">
              {initials || "NQ"}
            </div>
            <h1 className="mt-4 text-2xl font-bold">{fullName}</h1>
            {(str("title") || str("organization")) && (
              <p className="mt-1 text-sm text-slate-300">
                {[str("title"), str("organization")].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>

          <div className="space-y-4 p-6">
            {str("bio") && <p className="text-center text-sm text-[#526075]">{str("bio")}</p>}

            <div className="grid grid-cols-2 gap-2">
              <a
                href={`/api/v1/public/${slug}/vcard`}
                className="rounded-xl bg-[#0D6E6E] px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#0A5757]"
              >
                Save Contact (.vcf)
              </a>
              <button
                type="button"
                onClick={() => setShowExchange((v) => !v)}
                className="rounded-xl border border-[#E2E7EE] bg-white px-4 py-2.5 text-sm font-semibold text-[#0E1726] hover:bg-slate-50"
              >
                Exchange Contact
              </button>
            </div>

            <div className="space-y-2 text-sm">
              {str("phone") && (
                <a
                  href={`tel:${str("phone")}`}
                  className="block rounded-xl bg-[#F7F8FA] px-4 py-3 text-[#0E1726] hover:bg-slate-100"
                >
                  <span className="text-xs text-[#526075]">Phone</span>
                  <div className="font-semibold">{str("phone")}</div>
                </a>
              )}
              {str("email") && (
                <a
                  href={`mailto:${str("email")}`}
                  className="block rounded-xl bg-[#F7F8FA] px-4 py-3 text-[#0E1726] hover:bg-slate-100"
                >
                  <span className="text-xs text-[#526075]">Email</span>
                  <div className="font-semibold">{str("email")}</div>
                </a>
              )}
              {str("website") && (
                <a
                  href={str("website")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl bg-[#F7F8FA] px-4 py-3 text-[#0E1726] hover:bg-slate-100"
                >
                  <span className="text-xs text-[#526075]">Website</span>
                  <div className="truncate font-semibold text-[#0D6E6E]">{str("website")}</div>
                </a>
              )}
              {str("address") && (
                <div className="rounded-xl bg-[#F7F8FA] px-4 py-3 text-[#0E1726]">
                  <span className="text-xs text-[#526075]">Location</span>
                  <div className="font-semibold">{str("address")}</div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={walletBusy !== null}
                onClick={() => requestWallet("google")}
                className="rounded-xl border border-[#E2E7EE] bg-white px-3 py-2.5 text-xs font-semibold text-[#0E1726] hover:bg-slate-50 disabled:opacity-50"
              >
                {walletBusy === "google" ? "Preparing..." : "Add to Google Wallet"}
              </button>
              <button
                type="button"
                disabled={walletBusy !== null}
                onClick={() => requestWallet("apple")}
                className="rounded-xl border border-[#E2E7EE] bg-white px-3 py-2.5 text-xs font-semibold text-[#526075] hover:bg-slate-50 disabled:opacity-50"
              >
                {walletBusy === "apple" ? "Checking..." : "Apple Wallet"}
              </button>
            </div>

            {walletStatus && (
              <div className="rounded-xl border border-[#E2E7EE] bg-[#F7F8FA] p-3 text-xs text-[#0E1726]">
                <p>{walletStatus}</p>
                {walletSaveUrl && (
                  <a
                    href={walletSaveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block rounded-lg bg-[#0D6E6E] px-3 py-1.5 font-semibold text-white hover:bg-[#0A5757]"
                  >
                    Open Google Wallet pass
                  </a>
                )}
              </div>
            )}

            {statusMsg && (
              <p
                className={`rounded-xl border p-3 text-xs ${
                  statusMsg.type === "ok"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {statusMsg.text}
              </p>
            )}

            {showExchange && (
              <form
                onSubmit={submitContactExchange}
                className="space-y-2.5 rounded-xl border border-[#E2E7EE] bg-[#F7F8FA] p-4"
              >
                <h2 className="text-sm font-semibold text-[#0E1726]">Share Your Contact</h2>
                <input
                  required
                  placeholder="Your Name"
                  value={exName}
                  onChange={(e) => setExName(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 text-xs focus:border-[#0D6E6E] focus:outline-none"
                />
                <input
                  type="email"
                  placeholder="Your Email"
                  value={exEmail}
                  onChange={(e) => setExEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 text-xs focus:border-[#0D6E6E] focus:outline-none"
                />
                <input
                  placeholder="Your Phone"
                  value={exPhone}
                  onChange={(e) => setExPhone(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 text-xs focus:border-[#0D6E6E] focus:outline-none"
                />
                <textarea
                  placeholder="Note (optional)"
                  value={exNotes}
                  onChange={(e) => setExNotes(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E7EE] bg-white px-3 py-2 text-xs focus:border-[#0D6E6E] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-[#0D6E6E] py-2 text-xs font-semibold text-white hover:bg-[#0A5757] disabled:opacity-50"
                >
                  {submitting ? "Sending..." : "Send Contact"}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    );
  }

  // --- 2. Multi-URL & Social Media Hub ---
  if (solutionType === "multi-url" || solutionType === "social-media") {
    const links = parsePipeLines(payload.linksText);
    return (
      <main className="flex-1 bg-[#F7F8FA] dark:bg-[#0E1726] px-4 py-12 text-center">
        <div className="mx-auto max-w-md">
          <h1 className="text-2xl font-bold text-[#0E1726]">{str("headline") || name}</h1>
          {str("bio") && <p className="mt-2 text-sm text-[#526075]">{str("bio")}</p>}
          <div className="mt-6 space-y-3">
            {links.map(([label, href], idx) => (
              <a
                key={idx}
                href={href || "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-2xl border border-[#E2E7EE] bg-white px-5 py-3.5 text-sm font-semibold text-[#0E1726] shadow-sm hover:border-[#0D6E6E] hover:text-[#0D6E6E]"
              >
                {label}
              </a>
            ))}
          </div>
        </div>
      </main>
    );
  }

  // --- 3. Form QR & Feedback QR ---
  if (solutionType === "form" || solutionType === "feedback") {
    const questions = String(payload.questionsText ?? "Your Name\nYour Email\nComments")
      .split(/\r?\n/)
      .map((q) => q.trim())
      .filter(Boolean);

    return (
      <main className="flex-1 bg-[#F7F8FA] dark:bg-[#0E1726] px-4 py-12">
        <form
          onSubmit={submitForm}
          className="mx-auto max-w-md space-y-4 rounded-2xl border border-[#E2E7EE] bg-white p-6 shadow-sm"
        >
          <h1 className="text-xl font-bold text-[#0E1726]">{str("headline") || name}</h1>
          {str("description") && <p className="text-sm text-[#526075]">{str("description")}</p>}

          {solutionType === "feedback" && (
            <div className="flex items-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-bold ${
                    star <= rating
                      ? "bg-[#0D6E6E] text-white"
                      : "bg-[#F7F8FA] text-[#526075]"
                  }`}
                >
                  {star}★
                </button>
              ))}
            </div>
          )}

          {questions.map((q) => (
            <div key={q}>
              <label className="mb-1 block text-xs font-medium text-[#526075]">{q}</label>
              <input
                required
                value={formAnswers[q] ?? ""}
                onChange={(e) => setFormAnswers((prev) => ({ ...prev, [q]: e.target.value }))}
                className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 text-sm focus:border-[#0D6E6E] focus:outline-none"
              />
            </div>
          ))}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#0D6E6E] py-2.5 text-sm font-semibold text-white hover:bg-[#0A5757] disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit"}
          </button>
          {statusMsg && (
            <p
              className={`rounded-lg border p-3 text-xs ${
                statusMsg.type === "ok"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {statusMsg.text}
            </p>
          )}
        </form>
      </main>
    );
  }

  // --- 4. Pet ID Tag ---
  if (solutionType === "pet-id-tag") {
    return (
      <main className="flex-1 bg-[#F7F8FA] dark:bg-[#0E1726] px-4 py-10">
        <div className="mx-auto max-w-md space-y-4 rounded-3xl border border-amber-200 bg-white p-6 shadow-sm">
          <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
            PET ID TAG
          </span>
          <h1 className="text-2xl font-bold text-[#0E1726]">{str("petName") || name}</h1>
          {str("breed") && <p className="text-sm text-[#526075]">{str("breed")}</p>}
          {str("notes") && <p className="rounded-xl bg-[#F7F8FA] p-3 text-sm text-[#0E1726]">{str("notes")}</p>}
          {str("ownerPhone") && (
            <a
              href={`tel:${str("ownerPhone")}`}
              className="block rounded-xl bg-[#0D6E6E] py-3 text-center text-sm font-semibold text-white hover:bg-[#0A5757]"
            >
              Call Owner ({str("ownerName") || str("ownerPhone")})
            </a>
          )}

          <form onSubmit={sendPetAlert} className="space-y-2.5 border-t border-[#E2E7EE] pt-4">
            <h2 className="text-sm font-semibold text-[#0E1726]">Alert Owner You Found This Pet</h2>
            <input
              required
              placeholder="Your Name"
              value={exName}
              onChange={(e) => setExName(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 text-xs focus:border-[#0D6E6E] focus:outline-none"
            />
            <input
              required
              placeholder="Your Phone"
              value={exPhone}
              onChange={(e) => setExPhone(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 text-xs focus:border-[#0D6E6E] focus:outline-none"
            />
            <input
              placeholder="Where you found the pet"
              value={exNotes}
              onChange={(e) => setExNotes(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 text-xs focus:border-[#0D6E6E] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-amber-500 py-2 text-xs font-semibold text-[#0E1726] hover:bg-amber-400 disabled:opacity-50"
            >
              {submitting ? "Sending..." : "Send Owner Alert"}
            </button>
            {statusMsg && (
              <p
                className={`rounded-lg border p-2.5 text-xs ${
                  statusMsg.type === "ok"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {statusMsg.text}
              </p>
            )}
          </form>
        </div>
      </main>
    );
  }

  // --- 5. Medical Alert ID ---
  if (solutionType === "medical-alert") {
    return (
      <main className="flex-1 bg-[#F7F8FA] dark:bg-[#0E1726] px-4 py-10">
        <div className="mx-auto max-w-md overflow-hidden rounded-3xl border border-red-200 bg-white shadow-sm">
          <div className="bg-red-600 p-6 text-white">
            <p className="text-xs font-bold uppercase tracking-widest">Emergency Medical Alert</p>
            <h1 className="mt-1 text-2xl font-bold">{str("patientName") || name}</h1>
            {str("bloodType") && <p className="mt-1 text-sm">Blood Type: {str("bloodType")}</p>}
          </div>
          <div className="space-y-3 p-6 text-sm">
            {str("allergies") && (
              <div className="rounded-xl bg-red-50 p-3">
                <p className="text-xs font-semibold text-red-800">ALLERGIES</p>
                <p className="text-[#0E1726]">{str("allergies")}</p>
              </div>
            )}
            {str("medications") && (
              <div className="rounded-xl bg-[#F7F8FA] p-3">
                <p className="text-xs font-semibold text-[#526075]">MEDICATIONS</p>
                <p className="text-[#0E1726]">{str("medications")}</p>
              </div>
            )}
            {str("emergencyContactPhone") && (
              <a
                href={`tel:${str("emergencyContactPhone")}`}
                className="block rounded-xl bg-red-600 py-3 text-center font-semibold text-white hover:bg-red-700"
              >
                Call ICE: {str("emergencyContactName")} ({str("emergencyContactPhone")})
              </a>
            )}
          </div>
        </div>
      </main>
    );
  }

  // --- 6. Coupon ---
  if (solutionType === "coupon") {
    return (
      <main className="flex-1 bg-[#F7F8FA] dark:bg-[#0E1726] px-4 py-12 text-center">
        <div className="mx-auto max-w-md rounded-3xl border-2 border-dashed border-[#0E1726] bg-white p-8 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#526075]">
            {str("brand") || name}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold text-[#0E1726]">
            {str("offerHeadline") || "Special Discount"}
          </h1>
          <div className="mt-6 rounded-xl bg-[#0D6E6E] px-4 py-3 font-mono text-xl font-bold tracking-widest text-white">
            {str("couponCode") || "SAVE20"}
          </div>
          {str("validUntil") && (
            <p className="mt-3 text-xs text-[#526075]">Valid until {str("validUntil")}</p>
          )}
          {str("terms") && <p className="mt-4 text-xs text-[#526075]">{str("terms")}</p>}
        </div>
      </main>
    );
  }

  // --- 7. Restaurant Menu ---
  if (solutionType === "menu") {
    const items = parsePipeLines(payload.itemsText);
    const currency = str("currency") || "KES";
    return (
      <main className="flex-1 bg-[#F7F8FA] dark:bg-[#0E1726] px-4 py-10">
        <div className="mx-auto max-w-xl">
          <h1 className="text-2xl font-bold text-[#0E1726]">{str("restaurantName") || name}</h1>
          <div className="mt-6 space-y-3">
            {items.map(([cat, item, price, desc], idx) => (
              <div key={idx} className="rounded-xl border border-[#E2E7EE] bg-white p-4 shadow-sm">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <span className="text-xs font-medium uppercase text-[#526075]">{cat}</span>
                    <h2 className="font-semibold text-[#0E1726]">{item}</h2>
                  </div>
                  {price && (
                    <span className="font-mono text-sm font-semibold text-[#0D6E6E]">
                      {currency} {price}
                    </span>
                  )}
                </div>
                {desc && <p className="mt-1 text-xs text-[#526075]">{desc}</p>}
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  // --- 8. Celebration QR ---
  if (solutionType === "celebration") {
    return (
      <main className="flex-1 bg-[#F7F8FA] dark:bg-[#0E1726] px-4 py-14 text-center">
        <div className="mx-auto max-w-md rounded-3xl bg-gradient-to-br from-[#0E1726] via-[#0D6E6E] to-teal-500 p-8 text-white shadow-xl">
          <p className="text-xs font-semibold uppercase tracking-widest opacity-80">Celebration</p>
          <h1 className="mt-2 text-3xl font-extrabold">{str("occasion") || name}</h1>
          {str("recipient") && <p className="mt-2 text-lg font-medium">For {str("recipient")}</p>}
          <p className="mt-6 rounded-2xl bg-white/15 p-5 text-sm leading-relaxed">
            {str("message") || "Wishing you all the best!"}
          </p>
          {str("sender") && <p className="mt-4 text-xs opacity-85">{str("sender")}</p>}
        </div>
      </main>
    );
  }

  // --- 9. Universal Renderer ---
  return (
    <main className="flex-1 bg-[#F7F8FA] dark:bg-[#0E1726] px-4 py-10">
      <div className="mx-auto max-w-xl space-y-4 rounded-2xl border border-[#E2E7EE] bg-white p-7 shadow-sm">
        <span className="inline-block rounded-full bg-[#0D6E6E]/10 px-3 py-1 text-xs font-semibold uppercase text-[#0D6E6E]">
          {solutionType}
        </span>
        <h1 className="text-2xl font-bold text-[#0E1726]">
          {str("headline") || str("productName") || str("eventName") || str("businessName") || str("appName") || name}
        </h1>
        {str("gtin") && (
          <p className="rounded-lg bg-[#F7F8FA] px-3 py-2 font-mono text-xs text-[#0E1726]">
            GS1 GTIN: {str("gtin")} {str("lot") ? `· LOT ${str("lot")}` : ""}{" "}
            {str("serial") ? `· SN ${str("serial")}` : ""}
          </p>
        )}
        {str("description") && <p className="text-sm text-[#526075]">{str("description")}</p>}

        {str("pdfUrl") && (
          <a
            href={str("pdfUrl")}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl bg-[#0D6E6E] py-3 text-center text-sm font-semibold text-white hover:bg-[#0A5757]"
          >
            Open / Download PDF
          </a>
        )}

        {payload.pdfsText ? (
          <div className="space-y-2">
            {parsePipeLines(payload.pdfsText).map(([title, url], i) => (
              <a
                key={i}
                href={url || "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-xl border border-[#E2E7EE] p-3 text-sm font-medium text-[#0E1726] hover:border-[#0D6E6E] hover:text-[#0D6E6E]"
              >
                {title} →
              </a>
            ))}
          </div>
        ) : null}

        {payload.imagesText ? (
          <div className="grid grid-cols-2 gap-3">
            {parsePipeLines(payload.imagesText).map(([caption, url], i) => (
              <figure key={i} className="overflow-hidden rounded-xl border border-[#E2E7EE]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={caption} className="h-36 w-full object-cover" />
                {caption && <figcaption className="p-2 text-xs text-[#526075]">{caption}</figcaption>}
              </figure>
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2 pt-2">
          {str("iosUrl") && (
            <a
              href={str("iosUrl")}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-[#0E1726] px-4 py-2.5 text-xs font-semibold text-white"
            >
              Download on App Store
            </a>
          )}
          {str("androidUrl") && (
            <a
              href={str("androidUrl")}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-[#0D6E6E] px-4 py-2.5 text-xs font-semibold text-white"
            >
              Get it on Google Play
            </a>
          )}
          {(str("buyUrl") || str("rsvpUrl") || str("facebookUrl") || str("ctaUrl") || str("website")) && (
            <a
              href={str("buyUrl") || str("rsvpUrl") || str("facebookUrl") || str("ctaUrl") || str("website")}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-[#0D6E6E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0A5757]"
            >
              {str("ctaLabel") || "Open Link"}
            </a>
          )}
        </div>
      </div>
    </main>
  );
}

export function PublicSolutionClient(props: Props) {
  const hideBranding = parseHideNuktaBranding(props.payload.hideNuktaBranding);

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] dark:bg-[#0E1726]">
      <div className="flex flex-1 flex-col">
        <PublicSolutionPageBody {...props} />
      </div>
      {hideBranding ? null : <PublicCardFooter />}
    </div>
  );
}
