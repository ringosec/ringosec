// The weekly fix article says what stops the workflow from showing or a PR from opening. Reads the built site: run `npm run build` first.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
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
  const at = ["npm install -g --allow-git=all github:ringosec/scan", "ringosec init --fix", "commit it to your default branch"].map((s) => text.indexOf(s));
  assert.ok(at[0] >= 0 && at[0] < at[1] && at[1] < at[2], String(at));
});

test("it says which line turns the dry run off", () => {
  assert.match(text, /change dry-run: true to dry-run: false/);
});

// The README pins a real commit, so the help must not ask for one. To check the README too:
// SCAN_REPO=<checkout of ringosec/scan> (SCAN_REF, default HEAD). Any .md file there may hold the workflow.
test("it asks for no edit of the commit in the README's copy", () => {
  assert.doesNotMatch(text, /full commit sha|replace /i);
});

test("the README it ships with pins a real commit", { skip: !process.env.SCAN_REPO && "set SCAN_REPO" }, () => {
  const args = ["-C", process.env.SCAN_REPO, "grep", "-h", "workflows/fix.yml@", process.env.SCAN_REF || "HEAD", "--", "*.md"];
  const pins = execFileSync("git", args, { encoding: "utf8" }).trim().split("\n");
  for (const pin of pins) assert.match(pin, /fix\.yml@[0-9a-f]{40}\b/);
});

test("it asks for no dry-run box: the written file has none", () => {
  assert.doesNotMatch(text, /ticked/);
});

test("it does not say the copied file opens real pull requests at once", () => {
  assert.doesNotMatch(text, /from the start/);
});

test("before the steps, it says what a repo needs", () => {
  const before = text.slice(0, text.indexOf("npm install -g --allow-git=all github:ringosec/scan"));
  assert.match(before, /Before you start/);
  assert.match(before, /npm test\b.*test-command/);
  assert.match(before, /Node 20\.19 or later/);
  assert.match(before, /github\.com/);
  assert.match(before, /organization owner.*ringosec\/\*, actions\/\*/);
});

test("the install article says it leaves dependencies out, and links to the weekly fix", () => {
  const install = readFileSync(new URL("../out/help/install.html", import.meta.url), "utf8").match(/<article\b[\s\S]*?<\/article>/)?.[0] ?? "";
  assert.match(install, /does not check your dependencies[\s\S]*<a [^>]*href="\/help\/weekly-fix"/);
});

test("it says which Node version the tests run on", () => {
  assert.match(text, /Node version in \.nvmrc\b.*newest LTS/);
});

test("it says an organization can lock the pull request setting, and who unlocks it", () => {
  const at = text.indexOf("Allow GitHub Actions to create and approve pull requests");
  assert.ok(at >= 0);
  assert.match(text.slice(at, at + 250), /organization.*lock.*organization owner/);
});

test("it says to join several test commands with && and to use no pipe", () => {
  assert.match(text.replace(/&amp;/g, "&"), /test-command.*join them with && .*no pipe/);
});

test("no page names a limit of 5 packages", () => {
  const found = spawnSync("git", ["grep", "-nE", "(at most|up to) (5|five) (packages|upgrades)", "--", "content", "app"], { cwd: new URL("..", import.meta.url), encoding: "utf8" });
  assert.equal(found.status, 1, found.stdout + found.stderr); // 1: nothing found
});

test("it says a failed upgrade is not tried again, and which permission that needs", () => {
  assert.match(text, /only versions at least 7 days old/);
  assert.match(text, /tests failed is not tried again until the package or your code changes/);
  assert.match(text, /actions: read.*older workflow file.*still works without it/);
});

test("it says major upgrades are off by default, and how to turn them on", () => {
  assert.doesNotMatch(text, /makes no major upgrades/);
  assert.match(text, /Major upgrades are off by default/);
  assert.match(text, /second job.*another name.*major: true.*with:/);
});
