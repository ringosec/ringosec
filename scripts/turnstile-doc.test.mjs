// TURNSTILE_SECRET makes the Worker refuse every form without a widget answer. Until a page renders the widget, the setup page has to say so.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");

test("the Cloudflare page warns against the secret while no page renders the widget", () => {
  const pages = execFileSync("git", ["ls-files", "*.tsx"], { cwd: new URL("..", import.meta.url), encoding: "utf8" }).trim().split("\n");
  assert.ok(pages.length > 5);
  if (pages.some((p) => /cf-turnstile|challenges\.cloudflare\.com\/turnstile/.test(read(p)))) return;
  assert.match(read("docs/cloudflare.md"), /Do not set `TURNSTILE_SECRET`/);
});
