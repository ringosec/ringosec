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

// The text a visitor reads, without the tags.
const text = article.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ");

test("it gives both setup commands, in order, then the commit", () => {
  const at = ["npm install -g github:ringosec/scan", "ringosec init --fix", "commit it to your default branch"].map((s) => text.indexOf(s));
  assert.ok(at[0] >= 0 && at[0] < at[1] && at[1] < at[2], String(at));
});

test("it says which line turns the dry run off", () => {
  assert.match(text, /change dry-run: true to dry-run: false/);
});

test("it says the placeholder in the README's copy must be replaced", () => {
  assert.match(text, /replace <full commit sha> with a commit of ringosec\/scan/);
});

test("it asks for no dry-run box: the written file has none", () => {
  assert.doesNotMatch(text, /ticked/);
});
