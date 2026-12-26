// A shared link shows our card, and the tab shows our icon. Reads the built site: run `npm run build` first.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const out = new URL("../out/", import.meta.url);
const SITE = "https://ringosec.com/";

const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, "g")) ?? [];
const attr = (tag, name) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
const meta = (html, key) => {
  const tag = tags(html, "meta").find((t) => (attr(t, "property") ?? attr(t, "name")) === key);
  return tag && attr(tag, "content");
};
const file = (url) => new URL(new URL(url, SITE).pathname.slice(1), out);

for (const page of ["index.html", "help.html"]) {
  const html = readFileSync(new URL(page, out), "utf8");

  test(`${page}: the share image is an absolute link to a file we ship`, () => {
    for (const key of ["og:image", "twitter:image"]) {
      const image = meta(html, key);
      assert.ok(image?.startsWith(SITE), `${key} is ${image}`);
      assert.ok(existsSync(file(image)), `${image} is not in out/`);
    }
    assert.equal(meta(html, "twitter:card"), "summary_large_image");
  });

  test(`${page}: every icon link points to a file we ship`, () => {
    const icons = tags(html, "link").filter((t) => /^(icon|apple-touch-icon)$/.test(attr(t, "rel") ?? ""));
    assert.deepEqual([...new Set(icons.map((t) => attr(t, "rel")))].sort(), ["apple-touch-icon", "icon"]);
    for (const t of icons) assert.ok(existsSync(file(attr(t, "href"))), `${attr(t, "href")} is not in out/`);
  });
}

test("the home page description leads with the weekly fix pull request", () => {
  const html = readFileSync(new URL("index.html", out), "utf8");
  for (const key of ["description", "og:description"]) assert.match(meta(html, key) ?? "", /^One grouped dependency fix PR a week/);
});
