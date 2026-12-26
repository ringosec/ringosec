// The changelog and the scan README must agree on what the weekly fix has done. Reads the built site: run `npm run build` first.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const html = readFileSync(new URL("../out/changelog.html", import.meta.url), "utf8");

test("the changelog does not deny the weekly fix's first pull request", () => {
  assert.doesNotMatch(html, /has not opened a real pull request/);
});

test("it claims one real pull request, on our own repo, and no more", () => {
  assert.match(html, /It has opened one real pull request, on one of our own repos\./);
});
