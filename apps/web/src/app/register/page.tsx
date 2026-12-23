"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          workspaceName: workspaceName.trim() || undefined,
          email,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Registration failed.");
        return;
      }
      router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F8FA] px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-[#E2E7EE] bg-white p-7 shadow-sm">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <BrandMark size={28} />
          <span className="text-lg font-bold tracking-tight text-[#0E1726]">NuktaQR</span>
        </Link>

        <h1 className="mt-6 text-xl font-bold text-[#0E1726]">Create your workspace</h1>
        <p className="mt-1 text-xs text-[#526075]">
          Create dynamic QR codes, landing pages, and print sheets.
        </p>

        {error && (
          <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#526075]">Full name</label>
            <input
              type="text"
              required
              placeholder="Jane Muthoni"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 text-sm focus:border-[#0D6E6E] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#526075]">
              Workspace name (optional)
            </label>
            <input
              type="text"
              placeholder="My Brand"
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 text-sm focus:border-[#0D6E6E] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#526075]">Email</label>
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="you@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 text-sm focus:border-[#0D6E6E] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#526075]">
              Password (8+ characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-[#E2E7EE] px-3 py-2 text-sm focus:border-[#0D6E6E] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#0D6E6E] py-2.5 text-sm font-semibold text-white hover:bg-[#0A5757] disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#526075]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#0D6E6E] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
