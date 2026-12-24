import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db, qrCodes } from "@nuktaqr/db";
import { verifyToken } from "@/lib/auth";
import { PublicSolutionClient } from "@/components/PublicSolutionClient";
import { BrandMark } from "@/components/BrandMark";

async function findPublicRecord(slug: string) {
  return db.query.qrCodes.findFirst({ where: eq(qrCodes.slug, slug) }).catch(() => null);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const record = await findPublicRecord(slug);

  if (!record || !record.isActive || record.deletedAt) {
    return {};
  }

  return {
    title: record.name,
    openGraph: {
      title: record.name,
      images: [
        {
          url: "/opengraph-image.png",
          width: 1200,
          height: 630,
          alt: "NuktaQR",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: record.name,
      images: ["/opengraph-image.png"],
    },
  };
}

export default async function PublicSolutionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const record = await findPublicRecord(slug);

  if (!record || !record.isActive || record.deletedAt) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#F7F8FA] px-6 text-center">
        <div className="max-w-sm rounded-2xl border border-[#E2E7EE] bg-white p-8 shadow-sm">
          <div className="mx-auto flex justify-center">
            <BrandMark size={36} />
          </div>
          <h1 className="mt-4 text-xl font-bold text-[#0E1726]">QR Page Not Found</h1>
          <p className="mt-2 text-sm text-[#526075]">
            No active NuktaQR page exists for{" "}
            <code className="rounded bg-[#F7F8FA] px-1.5 py-0.5 font-mono text-xs text-[#0E1726]">
              {slug}
            </code>
            .
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-lg bg-[#0D6E6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A5757]"
          >
            Create a QR code
          </Link>
        </div>
      </main>
    );
  }

  let passcodeLocked = Boolean(record.passcodeHash);
  if (passcodeLocked) {
    const jar = await cookies();
    const token = verifyToken(jar.get(`nuktaqr_unlock_${slug}`)?.value);
    if (token && token.userId === record.id) {
      passcodeLocked = false;
    }
  }

  return (
    <PublicSolutionClient
      slug={record.slug}
      name={record.name}
      solutionType={record.solutionType}
      payload={record.payload}
      passcodeLocked={passcodeLocked}
    />
  );
}
