// The help centre says how to leave the weekly fix. Reads the built site: run `npm run build` first.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const file = (slug) => new URL(`../out/help/${slug}.html`, import.meta.url);
const article = (slug) => (existsSync(file(slug)) ? readFileSync(file(slug), "utf8").match(/<article\b[\s\S]*?<\/article>/)?.[0] ?? "" : "");
const text = article("turn-off-weekly-fix").replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ");

test("it says how to pause, turn off and get a closed upgrade again", () => {
  for (const step of [
    /Disable workflow/,
    /Delete \.github\/workflows\/ringosec-fix\.yml and commit/,
    /delete its branch, ringosec\/fix/,
    /Allow GitHub Actions to create and approve pull requests back off/,
    /delete the package from its last line/,
    /nothing to delete on our side/,
  ]) assert.match(text, step);
});

test("the setup article links to it", () => {
  assert.match(article("weekly-fix"), /href="\/help\/turn-off-weekly-fix"/);
});

test("a search for uninstall finds it", () => {
  const source = readFileSync(new URL("../content/help.tsx", import.meta.url), "utf8");
  const words = source.match(/slug: 'turn-off-weekly-fix'[\s\S]*?keywords: '([^']*)'/)?.[1] ?? "";
  for (const word of ["pause", "disable", "remove", "uninstall", "stop"]) assert.ok(words.split(" ").includes(word), word);
});
