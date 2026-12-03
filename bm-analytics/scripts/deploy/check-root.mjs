import fs from "node:fs/promises";
import assert from "node:assert/strict";
const dir = new URL("../../apps/web/dist/", import.meta.url);
const html = await fs.readFile(new URL("index.html", dir), "utf8");
assert.match(html, /src="\/assets\//);
assert.match(html, /href="\/manifest.webmanifest"/);
assert.doesNotMatch(html, /\/EstateAtlas\//);
const manifest = JSON.parse(
  await fs.readFile(new URL("manifest.webmanifest", dir), "utf8")
);
assert.equal(manifest.scope, "/");
assert.equal(manifest.start_url, "/");
assert.equal(manifest.name, "Behn Meyer Agri Analytics");
assert.deepEqual(manifest.icons.map(icon => icon.src), ["/branding/mapintel-192.png", "/branding/mapintel-512.png"]);
for (const icon of manifest.icons) {
  const bytes = await fs.readFile(new URL(icon.src.slice(1), dir));
  assert.equal(bytes.subarray(1, 4).toString(), "PNG");
}
assert.match(html, /rel="icon"[^>]+href="\/branding\/agrinexus-icon.png"/);
const icon = await fs.readFile(new URL("branding/agrinexus-icon.png", dir));
assert.equal(icon.subarray(1, 4).toString(), "PNG");
const sw = await fs.readFile(new URL("sw.js", dir), "utf8");
assert.ok(sw.includes('const BASE = "/"'));
assert.ok(sw.includes('url.pathname.startsWith("/api/")'));
assert.ok(!sw.includes("__SHELL_FILES__"));
assert.ok(sw.includes("/branding/agrinexus-icon.png"));
console.log("Behn Meyer root assets, manifest and service-worker checks passed");
