// The help centre names the three commands that answer without any setup. Reads the built site: run `npm run build` first.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const file = (path) => new URL(`../${path}`, import.meta.url);
const text = (slug = "commands") => {
  assert.ok(existsSync(file(`out/help/${slug}.html`)), "no article");
  const html = readFileSync(file(`out/help/${slug}.html`), "utf8");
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

test("it explains ringosec done: the command, its four answers, and that it runs your tests", () => {
  assert.match(text(), /ringosec done --base origin\/main/);
  for (const answer of ["Done", "Not done", "Needs a person", "Not checked"]) assert.match(text(), new RegExp(`${answer}:`));
  assert.match(text(), /runs npm test/);
  assert.match(text(), /top folder of the repository/);
  assert.doesNotMatch(text(), /Two commands/);
});

test("the inputs article explains changed-only, off by default, and the fetch-depth it needs", () => {
  assert.match(text("inputs"), /changed-only \(default false\)/);
  assert.match(text("inputs"), /fetch-depth: 2/);
});
