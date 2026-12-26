import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F7F8FA] px-6 text-center">
      <div className="max-w-sm rounded-2xl border border-[#E2E7EE] bg-white p-8 shadow-sm">
        <div className="mx-auto flex justify-center">
          <BrandMark size={36} />
        </div>
        <h1 className="mt-4 text-xl font-bold text-[#0E1726]">Page not found</h1>
        <p className="mt-2 text-sm text-[#526075]">
          This NuktaQR page does not exist or is no longer active.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-[#0D6E6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A5757]"
        >
          Back to home
        </Link>
      </div>
    </main>
  );
}
