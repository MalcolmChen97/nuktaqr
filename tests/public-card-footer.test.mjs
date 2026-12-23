import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const clientSrc = readFileSync(resolve("apps/web/src/components/PublicSolutionClient.tsx"), "utf8");
const fieldsSrc = readFileSync(resolve("packages/solutions/src/fields.ts"), "utf8");
const pageSrc = readFileSync(resolve("apps/web/src/app/p/[slug]/page.tsx"), "utf8");

test("public card pages render a Made with NuktaQR footer with links to / and /register", () => {
  assert.match(pageSrc, /PublicSolutionClient/);
  assert.match(clientSrc, /Made with NuktaQR/);
  assert.match(clientSrc, /Create yours/);
  assert.match(clientSrc, /href=["']\/["']/);
  assert.match(clientSrc, /href=["']\/register["']/);
  assert.match(clientSrc, /<Link[\s\S]*Made with NuktaQR/);
  assert.match(clientSrc, /<Link[\s\S]*Create yours/);
});

test("public card footer is hidden when hideNuktaBranding is true", () => {
  assert.match(fieldsSrc, /key: "hideNuktaBranding"/);
  assert.match(fieldsSrc, /type: "checkbox"/);
  assert.match(fieldsSrc, /export function parseHideNuktaBranding/);
  assert.match(fieldsSrc, /return value === true/);
  assert.match(clientSrc, /parseHideNuktaBranding\(props\.payload\.hideNuktaBranding\)/);
  assert.match(clientSrc, /hideBranding \? null : <PublicCardFooter \/>/);
});
