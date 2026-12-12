import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import sharp from "sharp";

const dist = new URL("../dist/", import.meta.url);

test("built pages share a content-addressed PNG with Open Graph and X", async (t) => {
  if (!existsSync(dist)) return t.skip("Run pnpm build first");

  const cards = new Map();
  for (const path of readdirSync(dist, { recursive: true })) {
    if (!path.endsWith("index.html") || path === "projects/index.html")
      continue;
    const page = readFileSync(new URL(path, dist), "utf8");
    const { document } = new JSDOM(page).window;
    const meta = (selector) => document.head.querySelector(selector)?.content;
    const image = new URL(meta('meta[property="og:image"]'));
    const alt = meta('meta[property="og:image:alt"]');

    assert.equal(image.origin, "https://nstlopez.com", path);
    assert.ok(alt, path);
    if (path.startsWith("blog/") && path !== "blog/index.html") {
      assert.equal(meta('meta[property="og:type"]'), "article", path);
    }
    assert.equal(meta('meta[property="og:image:type"]'), "image/png", path);
    assert.equal(meta('meta[property="og:image:width"]'), "1200", path);
    assert.equal(meta('meta[property="og:image:height"]'), "630", path);
    assert.equal(
      meta('meta[name="twitter:card"]'),
      "summary_large_image",
      path,
    );
    assert.equal(meta('meta[name="twitter:image"]'), image.href, path);
    assert.equal(meta('meta[name="twitter:image:alt"]'), alt, path);

    const png = readFileSync(new URL(image.pathname.slice(1), dist));
    const hash = createHash("sha256").update(png).digest("hex").slice(0, 16);
    assert.equal(image.pathname, `/og/${hash}.png`, path);
    const { format, width, height } = await sharp(png).metadata();
    assert.deepEqual([format, width, height], ["png", 1200, 630], path);
    cards.set(path, image.href);

    if (path === "index.html")
      assert.equal(alt, "Néstor López · Software engineer");
    if (path === "blog/my-planetary-datacenter-ii/index.html") {
      assert.match(alt, /One homelab\. Two regions\./);
      assert.match(page, /planetary-datacenter-ii-topology/);
    }
  }

  assert.ok(cards.has("index.html"));
  assert.ok(cards.has("blog/my-planetary-datacenter-ii/index.html"));
  for (const [path, url] of cards) {
    if (path !== "index.html")
      assert.notEqual(url, cards.get("index.html"), path);
  }
});
