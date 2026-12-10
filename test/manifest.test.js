import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
const pkg = JSON.parse(readFileSync("package.json", "utf8"));

// Paths that scripts/zip.js puts in the extension zip.
const ZIPPED = ["manifest.json", "options.html", "options.js", "icons/", "src/"];
const inZip = (p) => ZIPPED.some((z) => (z.endsWith("/") ? p.startsWith(z) : p === z));

function referencedFiles(m) {
  return [
    m.background.service_worker,
    m.options_ui.page,
    ...Object.values(m.icons),
    ...Object.values(m.action.default_icon),
  ];
}

test("manifest is Manifest V3 and its version matches package.json", () => {
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.version, pkg.version);
});

test("every file the manifest names exists and is packed by zip.js", () => {
  for (const p of referencedFiles(manifest)) {
    assert.ok(existsSync(p), `missing: ${p}`);
    assert.ok(inZip(p), `not in zip: ${p}`);
  }
});

test("scripts loaded by the options page exist and are packed", () => {
  const html = readFileSync(manifest.options_ui.page, "utf8");
  const srcs = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(srcs.length > 0);
  for (const p of srcs) {
    assert.ok(existsSync(p), `missing: ${p}`);
    assert.ok(inZip(p), `not in zip: ${p}`);
  }
});

test("host access is limited to the Gemini API", () => {
  assert.deepEqual(manifest.host_permissions, ["https://generativelanguage.googleapis.com/*"]);
});
