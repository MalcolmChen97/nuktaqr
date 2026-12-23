"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BrandMark } from "./BrandMark";

interface MeResponse {
  user?: { email: string; name?: string | null };
  workspace?: { workspaceName?: string };
}

export function SiteHeader() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    fetch("/api/v1/auth/me")
      .then(async (res) => {
        if (res.ok) setMe((await res.json()) as MeResponse);
      })
      .catch(() => undefined)
      .finally(() => setChecked(true));
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E7EE] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark size={30} />
            <span className="text-lg font-bold tracking-tight text-[#0E1726]">NuktaQR</span>
          </Link>
          <nav className="hidden items-center gap-5 text-sm font-medium text-[#526075] md:flex">
            <Link href="/" className="text-[#0E1726]">
              Studio
            </Link>
            <Link href="/dashboard" className="hover:text-[#0E1726]">
              Dashboard
            </Link>
            <Link href="/dashboard/analytics" className="hover:text-[#0E1726]">
              Analytics
            </Link>
            <Link href="/dashboard/bulk" className="hover:text-[#0E1726]">
              Bulk Print
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5 text-sm">
          {!checked ? (
            <div className="h-9 w-28 animate-pulse rounded-lg bg-slate-100" />
          ) : me?.user ? (
            <>
              <span className="hidden rounded-full border border-[#E2E7EE] bg-[#F7F8FA] px-3 py-1 text-xs font-medium text-[#526075] sm:inline-block">
                {me.user.email}
              </span>
              <Link
                href="/dashboard"
                className="rounded-lg bg-[#0D6E6E] px-4 py-2 font-medium text-white hover:bg-[#0A5757]"
              >
                Open dashboard
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg border border-[#E2E7EE] bg-white px-4 py-2 font-medium text-[#0E1726] hover:bg-slate-50"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[#0D6E6E] px-4 py-2 font-medium text-white hover:bg-[#0A5757]"
              >
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
