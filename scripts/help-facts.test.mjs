// The help page states facts about the workflow and the site; they must match what ships.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const article = (slug) => {
  const found = read("content/help.tsx").split(/(?=slug: ')/).find((a) => a.startsWith(`slug: '${slug}'`));
  assert.ok(found, `no help article ${slug}`);
  return found;
};

test("the code scanning snippet has actions: read and upload-sarif@v4", () => {
  const snippet = article("code-scanning").match(/<pre><code>\{`([\s\S]*?)`\}/)?.[1] ?? "";
  assert.match(snippet, /^ +actions: read\b/m);
  assert.match(snippet, /github\/codeql-action\/upload-sarif@v4$/m);
  assert.match(snippet, /^ +continue-on-error: true\b/m, "a private repository without code scanning must not get a failing job");
});

test("if the site loads PostHog, the privacy article names it", () => {
  if (/posthog\.init\(/.test(read("app/layout.tsx"))) assert.match(article("privacy"), /PostHog/);
});

test("the install article names the build folders the scan really skips", () => {
  const all = read("content/help.tsx");
  assert.doesNotMatch(all, /build output/);
  assert.match(all, /It skips <code>node_modules<\/code>, <code>dist<\/code>, <code>\.next<\/code>/);
});
