// The home page leads with the weekly fix PR and names the scan second. Reads the built site: run `npm run build` first.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const html = readFileSync(new URL("../out/index.html", import.meta.url), "utf8");
const hero = html.match(/<section[^>]*data-slot="hero"[\s\S]*?<\/section>/)?.[0] ?? "";
const text = hero.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

test("the headline and the line under it name the weekly fix PR and the tests", () => {
  const lead = hero.match(/<h1[\s\S]*?<\/h1>[\s\S]*?<\/p>/)?.[0].replace(/<[^>]*>/g, "") ?? "";
  assert.match(lead, /fix PR a week/);
  assert.match(lead, /only if your tests pass/);
});

test("the first link in the hero sets up the weekly fix", () => {
  assert.equal(hero.match(/<a\b[^>]*\bhref="([^"]*)"/)?.[1], "/help/weekly-fix");
});

test("the hero still names the scan, after the weekly fix PR", () => {
  assert.ok(text.indexOf("ringosec/scan@v1") > text.indexOf("fix PR a week"), text);
  assert.match(text, /injection, eval and unsafe MCP tool handlers/);
});

test("the scan's lines are copied only where the page says they are the code scan", () => {
  assert.doesNotMatch(hero, /aria-label="Copy /);
  const card = html.match(/<section[^>]*data-slot="cta-section"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.equal(card.match(/<a\b[^>]*\bhref="([^"]*)"/)?.[1], "/help/weekly-fix");
  assert.match(card, /Only want the code scan\?[\s\S]*aria-label="Copy - uses:/);
  assert.equal(html.split('aria-label="Copy - uses:').length, 2);
});
