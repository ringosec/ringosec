// Search engines see what we sell and find every public page. Reads the built site: run `npm run build` first.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

const out = new URL("../out/", import.meta.url);
const SITE = "https://ringosec.com";
const read = (name) => readFileSync(new URL(name, out), "utf8");
const listed = () => [...read("sitemap.xml").matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
const PRIVATE = /^(404|_not-found|admin)(\/|\.html$)|^404$/;

test("the home page title names the weekly fix PR", () => {
  const title = read("index.html").match(/<title>([^<]*)<\/title>/)?.[1];
  assert.match(title, /fix PR a week/i);
  assert.ok(title.length <= 60, `${title.length} characters: search results cut it`);
});

test("the sitemap lists every public page, and nothing else", () => {
  const pages = readdirSync(out, { recursive: true })
    .map((f) => f.replaceAll("\\", "/"))
    .filter((f) => f.endsWith(".html") && !PRIVATE.test(f))
    .map((f) => (f === "index.html" ? SITE : `${SITE}/${f.slice(0, -".html".length)}`));
  assert.ok(pages.length > 10, "the built site has pages");
  assert.deepEqual(listed().sort(), pages.sort());
});

test("robots.txt names the sitemap and leaves /admin out", () => {
  assert.ok(existsSync(new URL("robots.txt", out)), "out/robots.txt");
  const robots = read("robots.txt");
  assert.match(robots, /^Sitemap: https:\/\/ringosec\.com\/sitemap\.xml$/m);
  assert.match(robots, /^Allow: \/$/m);
  assert.doesNotMatch(robots, /admin|^Disallow: \S/im);
});
