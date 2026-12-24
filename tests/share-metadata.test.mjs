import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function pngSize(path) {
  const buf = readFileSync(path);
  assert.equal(buf.subarray(1, 4).toString("ascii"), "PNG");
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

test("root layout sets metadataBase and Open Graph plus Twitter card tags", () => {
  const layout = readFileSync(resolve("apps/web/src/app/layout.tsx"), "utf8");
  assert.match(layout, /metadataBase:\s*new URL\(process\.env\.NEXT_PUBLIC_APP_URL \|\| "http:\/\/localhost:3000"\)/);
  assert.match(layout, /openGraph:\s*\{/);
  assert.match(layout, /twitter:\s*\{/);
  assert.match(layout, /card:\s*"summary_large_image"/);
  assert.match(layout, /\/opengraph-image\.png/);
  assert.match(layout, /title:\s*siteTitle/);
  assert.match(layout, /description:\s*siteDescription/);
});

test("Open Graph image is 1200x630 and Apple touch icon is 180x180", () => {
  assert.deepEqual(pngSize(resolve("apps/web/src/app/opengraph-image.png")), {
    width: 1200,
    height: 630,
  });
  assert.deepEqual(pngSize(resolve("apps/web/src/app/apple-icon.png")), {
    width: 180,
    height: 180,
  });
});

test("public QR pages set the document title from the record name", () => {
  const pageSrc = readFileSync(resolve("apps/web/src/app/p/[slug]/page.tsx"), "utf8");
  assert.match(pageSrc, /export async function generateMetadata/);
  assert.match(pageSrc, /title:\s*record\.name/);
  assert.match(pageSrc, /if \(!record \|\| !record\.isActive \|\| record\.deletedAt\)/);
  assert.match(pageSrc, /card:\s*"summary_large_image"/);
  assert.match(pageSrc, /\/opengraph-image\.png/);
});
