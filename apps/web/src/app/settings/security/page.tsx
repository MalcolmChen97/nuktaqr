"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function SecuritySettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [setupData, setSetupData] = useState<{ secret: string; qrSvg: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/v1/auth/me")
      .then(async (res) => {
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        if (res.ok) {
          const data = await res.json();
          setMfaEnabled(Boolean(data.user?.mfaEnabled));
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function startSetup() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/v1/auth/mfa/setup", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error ?? "Could not start MFA setup." });
        return;
      }
      setSetupData(data);
    } catch {
      setMessage({ type: "err", text: "Network error while starting MFA setup." });
    } finally {
      setBusy(false);
    }
  }

  async function submitCode(action: "enable" | "disable") {
    const clean = code.replace(/\s+/g, "");
    if (clean.length !== 6) {
      setMessage({ type: "err", text: "Enter a valid 6-digit authenticator code." });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/v1/auth/mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: clean, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error ?? "Verification failed." });
        return;
      }
      setMfaEnabled(Boolean(data.mfaEnabled));
      setSetupData(null);
      setCode("");
      setMessage({
        type: "ok",
        text: action === "enable" ? "Two-factor authentication enabled." : "Two-factor authentication disabled.",
      });
    } catch {
      setMessage({ type: "err", text: "Network error while verifying code." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0E1726]">Security & MFA</h1>
        <p className="mt-1 text-sm text-[#526075]">
          Add a time-based one-time password from an authenticator app.
        </p>
      </div>

      <section className="rounded-2xl border border-[#E2E7EE] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#0E1726]">Authenticator App (TOTP)</h2>
            <p className="mt-0.5 text-xs text-[#526075]">
              Works with Google Authenticator, Authy, 1Password, and Bitwarden.
            </p>
          </div>
          {!loading && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                mfaEnabled
                  ? "bg-[#0D6E6E]/10 text-[#0D6E6E]"
                  : "bg-slate-100 text-[#526075]"
              }`}
            >
              {mfaEnabled ? "Enabled" : "Disabled"}
            </span>
          )}
        </div>

        {loading && (
          <div className="mt-6 h-10 w-48 animate-pulse rounded-lg bg-slate-100" />
        )}

        {!loading && !mfaEnabled && !setupData && (
          <button
            type="button"
            disabled={busy}
            onClick={startSetup}
            className="mt-6 rounded-lg bg-[#0D6E6E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A5757] disabled:opacity-50"
          >
            {busy ? "Preparing..." : "Set up authenticator app"}
          </button>
        )}

        {setupData && (
          <div className="mt-6 space-y-4 border-t border-[#E2E7EE] pt-5">
            <p className="text-sm text-[#526075]">
              Scan this QR code with your authenticator app, then enter the 6-digit code to confirm.
            </p>
            <div className="inline-block rounded-xl border border-[#E2E7EE] bg-white p-3">
              <div
                className="w-48 max-w-full [&>svg]:h-auto [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: setupData.qrSvg }}
              />
            </div>
            <p className="text-xs text-[#526075]">
              Manual setup key:{" "}
              <code className="rounded bg-[#F7F8FA] px-2 py-0.5 font-mono text-[#0E1726]">
                {setupData.secret}
              </code>
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="mfa-enable-code" className="sr-only">
                6-digit authenticator code
              </label>
              <input
                id="mfa-enable-code"
                inputMode="numeric"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                maxLength={6}
                className="w-40 rounded-lg border border-[#E2E7EE] px-3 py-2 text-center font-mono text-sm tracking-widest focus:border-[#0D6E6E] focus:outline-none"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => submitCode("enable")}
                className="rounded-lg bg-[#0D6E6E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A5757] disabled:opacity-50"
              >
                {busy ? "Verifying..." : "Confirm & enable"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSetupData(null);
                  setCode("");
                }}
                className="rounded-lg border border-[#E2E7EE] px-3 py-2 text-xs font-medium text-[#526075] hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {!loading && mfaEnabled && (
          <div className="mt-6 space-y-3 border-t border-[#E2E7EE] pt-5">
            <p className="text-xs text-[#526075]">
              To disable two-factor authentication, enter a current 6-digit code from your authenticator app:
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="mfa-disable-code" className="sr-only">
                6-digit authenticator code
              </label>
              <input
                id="mfa-disable-code"
                inputMode="numeric"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                maxLength={6}
                className="w-40 rounded-lg border border-[#E2E7EE] px-3 py-2 text-center font-mono text-sm tracking-widest focus:border-[#0D6E6E] focus:outline-none"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => submitCode("disable")}
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
              >
                {busy ? "Disabling..." : "Disable MFA"}
              </button>
            </div>
          </div>
        )}

        {message && (
          <p
            className={`mt-4 rounded-lg border px-3 py-2 text-xs ${
              message.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {message.text}
          </p>
        )}
      </section>
    </main>
  );
}
