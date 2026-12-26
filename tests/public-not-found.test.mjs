import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

test("missing public slugs call notFound and a branded not-found page exists", () => {
  const pagePath = resolve("apps/web/src/app/p/[slug]/page.tsx");
  const notFoundPath = resolve("apps/web/src/app/not-found.tsx");
  const pageSrc = readFileSync(pagePath, "utf8");

  assert.equal(existsSync(notFoundPath), true, "apps/web/src/app/not-found.tsx must exist");
  const notFoundSrc = readFileSync(notFoundPath, "utf8");

  assert.match(pageSrc, /from ["']next\/navigation["']/);
  assert.match(pageSrc, /notFound\(\)/);
  assert.match(pageSrc, /if \(!record \|\| !record\.isActive \|\| record\.deletedAt\)/);
  assert.match(pageSrc, /\.catch\(\(\) => null\)/);
  assert.equal(pageSrc.includes("QR Page Not Found"), false);

  assert.match(notFoundSrc, /BrandMark/);
  assert.match(notFoundSrc, /href=["']\/["']/);
  assert.match(notFoundSrc, /Back to home/);
});
