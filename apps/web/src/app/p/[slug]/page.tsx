import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, qrCodes } from "@nuktaqr/db";
import { verifyToken } from "@/lib/auth";
import { PublicSolutionClient } from "@/components/PublicSolutionClient";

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
    notFound();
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
