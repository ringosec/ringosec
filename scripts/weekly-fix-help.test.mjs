// The weekly fix article says what stops the workflow from showing or a PR from opening. Reads the built site: run `npm run build` first.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const html = readFileSync(new URL("../out/help/weekly-fix.html", import.meta.url), "utf8");
const article = html.match(/<article\b[\s\S]*?<\/article>/)?.[0] ?? "";

test("it says to commit the workflow to the default branch", () => {
  assert.match(article, /commit it to your default branch/);
});

test("it says private packages that need a token get no PR", () => {
  assert.match(article, /private packages that need a token/);
});

test("it says a git or file dependency gets no PR", () => {
  assert.match(article, /git or file dependency/);
});

test("it says GitHub turns the schedule off after 60 days without activity", () => {
  assert.match(article, /60 days without activity/);
});
