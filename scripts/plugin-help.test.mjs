// The Claude Code plugin has a help article, and its install command is the one on the home page. Reads the built site: run `npm run build` first.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const file = (f) => new URL(`../${f}`, import.meta.url);
const text = (html) => html.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, "").replace(/&quot;/g, '"');
const page = () => {
  assert.ok(existsSync(file("out/help/claude-code-plugin.html")), "no article");
  return readFileSync(file("out/help/claude-code-plugin.html"), "utf8").match(/<article\b[\s\S]*?<\/article>/)?.[0] ?? "";
};
const install = (html) => text(html).match(/claude plugin marketplace add \S+\s+claude plugin install ringosec@ringosec/)?.[0];

test("the article installs the plugin with the home page's command", () => {
  const home = install(readFileSync(file("out/index.html"), "utf8"));
  assert.ok(home);
  assert.equal(install(page()), home);
});

test("it says what is blocked, what is sent, what is missed and how to remove it", () => {
  const html = page();
  for (const said of ["malware report", "api.osv.dev", "registry.npmjs.org", "claude plugin uninstall ringosec@ringosec"]) assert.ok(text(html).includes(said), said);
  assert.match(html, /plugin\/README\.md#what-it-does-not-catch/);
});
