import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  buildVCard4,
  escapeVCardText,
  parseSocialLinksText,
} from "../packages/solutions/src/serializers.ts";

test("buildVCard4 preserves existing .vcf output for plain values", () => {
  const vcf = buildVCard4({
    firstName: "Prince",
    lastName: "Nzamuwe",
    organization: "NuktaQR",
    title: "Founder",
    phone: "+254 700 000 000",
    email: "hello@nzamuwe.com",
    website: "https://nzamuwe.com",
    address: "Nairobi",
    note: "Hello world",
  });

  assert.equal(
    vcf,
    [
      "BEGIN:VCARD",
      "VERSION:4.0",
      "N:Nzamuwe;Prince;;;",
      "FN:Prince Nzamuwe",
      "ORG:NuktaQR",
      "TITLE:Founder",
      "TEL;TYPE=work,voice:+254 700 000 000",
      "EMAIL;TYPE=work:hello@nzamuwe.com",
      "URL:https://nzamuwe.com",
      "ADR;TYPE=work:;;Nairobi;;;;",
      "NOTE:Hello world",
      "END:VCARD",
    ].join("\r\n")
  );
});

test("buildVCard4 escapes backslashes, commas, semicolons, and newlines per RFC 6350", () => {
  assert.equal(
    escapeVCardText("A\\B, C; D\r\nLine 2\nLine 3"),
    "A\\\\B\\, C\\; D\\nLine 2\\nLine 3"
  );

  const vcf = buildVCard4({
    firstName: "Ada, PhD",
    lastName: "Lovelace;Jr",
    organization: "Acme, Inc.; R&D\\Lab",
    title: "VP, Eng; Lead",
    address: "123 Main St, Suite 4; Nairobi",
    note: "Line 1\nLine 2, with; special\\chars",
  });

  const lines = vcf.split("\r\n");
  assert.ok(lines.includes("N:Lovelace\\;Jr;Ada\\, PhD;;;"));
  assert.ok(lines.includes("FN:Ada\\, PhD Lovelace\\;Jr"));
  assert.ok(lines.includes("ORG:Acme\\, Inc.\\; R&D\\\\Lab"));
  assert.ok(lines.includes("TITLE:VP\\, Eng\\; Lead"));
  assert.ok(lines.includes("ADR;TYPE=work:;;123 Main St\\, Suite 4\\; Nairobi;;;;"));
  assert.ok(lines.includes("NOTE:Line 1\\nLine 2\\, with\\; special\\\\chars"));
});

test("parseSocialLinksText and buildVCard4 emit optional social profile links", () => {
  const parsed = parseSocialLinksText(
    "LinkedIn | https://linkedin.com/in/princenzmw\n\nX | http://x.com/princenzmw\nhttps://github.com/princenzmw"
  );
  assert.deepEqual(parsed, [
    { label: "LinkedIn", url: "https://linkedin.com/in/princenzmw" },
    { label: "X", url: "http://x.com/princenzmw" },
    { url: "https://github.com/princenzmw" },
  ]);

  const vcf = buildVCard4({
    firstName: "Prince",
    socialLinks: parsed,
  });
  const lines = vcf.split("\r\n");
  assert.ok(lines.includes("X-SOCIALPROFILE;type=linkedin:https://linkedin.com/in/princenzmw"));
  assert.ok(lines.includes("X-SOCIALPROFILE;type=x:http://x.com/princenzmw"));
  assert.ok(lines.includes("URL:https://github.com/princenzmw"));
});

test("social links allow only http:// and https:// URLs and skip other schemes", () => {
  const parsed = parseSocialLinksText(
    [
      "LinkedIn | javascript:alert(1)",
      "Evil | data:text/html,<script>alert(1)</script>",
      "Mail | mailto:hello@example.com",
      "FTP | ftp://files.example.com",
      "Bad | not-a-url",
      "GitHub | https://github.com/princenzmw",
      "Blog | http://example.com/blog",
    ].join("\n")
  );
  assert.deepEqual(parsed, [
    { label: "GitHub", url: "https://github.com/princenzmw" },
    { label: "Blog", url: "http://example.com/blog" },
  ]);

  const vcf = buildVCard4({
    firstName: "Prince",
    socialLinks: [
      { label: "LinkedIn", url: "javascript:alert(1)" },
      { label: "Data", url: "data:text/plain,hi" },
      { label: "GitHub", url: "https://github.com/princenzmw" },
    ],
  });
  assert.ok(!vcf.includes("javascript:"));
  assert.ok(!vcf.includes("data:"));
  assert.ok(vcf.includes("X-SOCIALPROFILE;type=github:https://github.com/princenzmw"));
});

test("parseSocialLinksText returns [] for non-string input", () => {
  for (const bad of [null, undefined, 123, true, {}, ["https://github.com/princenzmw"]]) {
    assert.deepEqual(parseSocialLinksText(bad), []);
  }
});

test("digital-business-card and static vcard fields and vcard route wire the new properties", () => {
  const fieldsSrc = fs.readFileSync(path.resolve("packages/solutions/src/fields.ts"), "utf8");
  assert.match(fieldsSrc, /key:\s*"socialLinksText"/);
  assert.match(fieldsSrc, /vcard:\s*\[[\s\S]*?key:\s*"title"[\s\S]*?key:\s*"website"[\s\S]*?key:\s*"address"/);
  assert.match(fieldsSrc, /case "vcard":[\s\S]*?title:\s*str\("title"\)/);
  assert.match(fieldsSrc, /case "vcard":[\s\S]*?website:\s*str\("website"\)/);
  assert.match(fieldsSrc, /case "vcard":[\s\S]*?address:\s*str\("address"\)/);

  const routeSrc = fs.readFileSync(
    path.resolve("apps/web/src/app/api/v1/public/[slug]/vcard/route.ts"),
    "utf8"
  );
  assert.match(routeSrc, /parseSocialLinksText\(p\.socialLinksText\)/);
});
