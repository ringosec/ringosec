// The help centre names the two commands that answer without any setup. Reads the built site: run `npm run build` first.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const file = (path) => new URL(`../${path}`, import.meta.url);
const text = () => {
  assert.ok(existsSync(file("out/help/commands.html")), "no article");
  const html = readFileSync(file("out/help/commands.html"), "utf8");
  return (html.match(/<article\b[\s\S]*?<\/article>/)?.[0] ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
};

test("it gives one line to paste for each command", () => {
  assert.match(text(), /ringosec new --base origin\/main/);
  assert.match(text(), /ringosec were-we-hit/);
  assert.match(text(), /npm install -g --allow-git=all github:ringosec\/scan/);
});

test("it says what each command sends out", () => {
  assert.match(text(), /api\.osv\.dev.*registry\.npmjs\.org/);
  assert.match(text(), /--package name@version.*sends nothing/);
});

test("it says what the history search cannot find", () => {
  assert.match(text(), /bypassed the lockfile leaves no trace/);
});
