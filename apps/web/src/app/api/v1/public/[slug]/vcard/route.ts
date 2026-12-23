import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, qrCodes } from "@nuktaqr/db";
import { buildVCard4, parseSocialLinksText } from "@nuktaqr/solutions";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const record = await db.query.qrCodes.findFirst({ where: eq(qrCodes.slug, slug) });
  if (!record || !record.isActive || record.deletedAt) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const p = record.payload as Record<string, string>;
  const vcf = buildVCard4({
    firstName: p.firstName || record.name,
    lastName: p.lastName,
    organization: p.organization,
    title: p.title,
    phone: p.phone,
    email: p.email,
    website: p.website,
    address: p.address,
    note: p.bio,
    socialLinks: parseSocialLinksText(p.socialLinksText),
  });

  return new NextResponse(vcf, {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}.vcf"`,
    },
  });
}
