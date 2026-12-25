// The site says what is released: the Claude Code plugin on the home page, the 24 December v1 move in the changelog.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("the home page shows how to install the npm package check", () => {
  const page = read("app/page.tsx");
  assert.match(page, /claude plugin marketplace add ringosec\/scan/);
  assert.match(page, /claude plugin install ringosec@ringosec/);
  assert.match(page, /ringosec\/scan\/blob\/main\/plugin\/README\.md/);
  assert.doesNotMatch(page, /not released/);
});

test("the changelog names the weekly fix", () => {
  assert.match(read("app/(portal)/changelog/page.tsx"), /weekly fix/i);
});
