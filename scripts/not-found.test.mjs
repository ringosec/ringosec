// An address that does not exist still leads somewhere. Reads the built site: run `npm run build` first.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const out = new URL("../out/", import.meta.url);
const read = (name) => readFileSync(new URL(name, out), "utf8");

test("the missing page links to home, setup and help, and each one is a built page", () => {
  const main = read("404.html").match(/<main[^>]*>(.*?)<\/main>/s)?.[1] ?? "";
  const links = [...main.matchAll(/<a [^>]*href="([^"]*)"/g)].map((m) => m[1]);
  assert.deepEqual(links, ["/", "/help/install", "/help"]);
  for (const l of links) assert.ok(existsSync(new URL(l === "/" ? "index.html" : `${l.slice(1)}.html`, out)), l);
});

test("the missing page is not in the sitemap", () => {
  assert.doesNotMatch(read("sitemap.xml"), /404|not-found/);
});
