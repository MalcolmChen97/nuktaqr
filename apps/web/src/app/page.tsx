import { SiteHeader } from "@/components/SiteHeader";
import { QrStudioPreview } from "@/components/QrStudioPreview";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0E1726] sm:text-3xl">
              QR design studio
            </h1>
            <p className="mt-1 text-sm text-[#526075]">
              Create dynamic QR codes, hosted mobile pages, and PNG, SVG, PDF, or EPS print files.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#526075]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E7EE] bg-white px-3 py-1 font-medium text-[#0E1726]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              32 solutions
            </span>
          </div>
        </div>
        <QrStudioPreview />
      </main>
    </div>
  );
}
