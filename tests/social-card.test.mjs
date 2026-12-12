import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const dist = new URL("../dist/", import.meta.url);

test("the built article shares a fetchable image with Open Graph and X", (t) => {
  if (!existsSync(dist)) return t.skip("Run pnpm build first");

  const page = new URL("blog/my-planetary-datacenter-ii/index.html", dist);
  const { document } = new JSDOM(readFileSync(page, "utf8")).window;
  const meta = (selector) => document.head.querySelector(selector)?.content;
  const image = new URL(meta('meta[property="og:image"]'));

  assert.equal(image.origin, "https://nstlopez.com");
  assert.match(image.pathname, /planetary-datacenter-ii-topology/);
  assert.ok(existsSync(new URL(image.pathname.slice(1), dist)));
  assert.equal(meta('meta[name="twitter:card"]'), "summary_large_image");
  assert.equal(meta('meta[name="twitter:image"]'), image.href);
});
