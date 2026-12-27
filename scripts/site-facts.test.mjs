// The site agrees with the product. Reads the built site: run `npm run build` first.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { probe, status } from "../worker.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the home page copies the checkout step with the scan step", () => {
  const home = read("out/index.html");
  assert.match(home, /aria-label="Copy - uses: actions\/checkout@v5\n- uses: ringosec\/scan@v1"/);
  assert.match(home, /Add two lines to your workflow\./);
  assert.doesNotMatch(home, /Add one line/);
});

test("the roadmap lists the npm package check as working today, in the plugin", () => {
  const sections = read("out/roadmap.html").match(/<section\b[\s\S]*?<\/section>/g) ?? [];
  const works = sections.find((s) => s.includes("Works today")) ?? "";
  assert.match(works, /Check npm packages before your agent installs them/);
  assert.match(works, /Claude Code plugin, not in scan@v1/);
  assert.doesNotMatch(read("out/roadmap.html"), /A verdict before your agent installs/);
});

// D1's prepare, bind, all and batch over SQLite, with the real table layout.
function d1() {
  const db = new DatabaseSync(":memory:");
  db.exec(read("migrations/0001_status.sql"));
  const prepare = (sql, args = []) => ({
    bind: (...bound) => prepare(sql, bound),
    all: async () => ({ results: db.prepare(sql).all(...args) }),
  });
  return { db, DB: { prepare, batch: (list) => Promise.all(list.map((s) => s.all())) } };
}

test("the status page, its answer and the probes leave the billing parts out", async () => {
  const { db, DB } = d1();
  for (const name of ["site", "entitlement", "checkout"]) {
    db.prepare("INSERT INTO components VALUES (?, ?, '2026-12-01', '2026-12-01')").run(name, name === "site" ? 1 : 0);
    db.prepare("INSERT INTO incidents (component, started, detail) VALUES (?, '2026-12-01', 'old')").run(name);
  }

  const network = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => (calls++, Response.json({ data: [] }));
  try {
    await probe({ DB, ASSETS: { fetch: async () => new Response("page") } }, "2026-12-26");
  } finally {
    globalThis.fetch = network;
  }
  assert.equal(calls, 0, "the Worker's probe calls no billing service");

  const answer = await status({ DB });
  assert.deepEqual(Object.keys(answer.components), ["site"]);
  assert.deepEqual(answer.incidents.map((i) => i.component), ["site"]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM components").get().n, 3, "old rows are kept");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM incidents").get().n, 3, "old incidents are kept");

  assert.doesNotMatch(read("app/(portal)/status/page.tsx"), /entitlement|checkout/i);

  const paths = [];
  const server = createServer((request, response) => { paths.push(request.url); response.end(); });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  try {
    const script = fileURLToPath(new URL("status.mjs", import.meta.url));
    const env = { ...process.env, SITE: `http://127.0.0.1:${server.address().port}`, SCAN: "" };
    await promisify(execFile)(process.execPath, [script], { env, timeout: 60_000 }).catch(() => {});
  } finally {
    server.close();
  }
  assert.deepEqual(paths, ["/"]);
});

test("the status page does not claim to check the Action, which the Worker does not probe", () => {
  assert.doesNotMatch(read("worker.mjs"), /['"]scan['"]/, "the Worker probes the Action now: name it on the page again");
  for (const f of ["page.tsx", "layout.tsx"]) assert.doesNotMatch(read(`app/(portal)/status/${f}`), /\bthe Action\b|GitHub Action/, f);
});

test("a click on a copy button is counted", () => {
  assert.match(read("out/index.html"), /<button[^>]*data-event="command_copied"[^>]*aria-label="Copy /);
});

test("a form sent before the script loads is posted to its handler, not put in the address", () => {
  const cases = [["out/support.html", "/api/support"], ["out/feedback.html", "/api/feedback"], ["out/help/privacy.html", "/api/survey"]];
  for (const [page, action] of cases) {
    const forms = read(page).match(/<form\b[^>]*>/g) ?? [];
    const own = forms.filter((f) => f.includes(`action="${action}"`));
    assert.equal(own.length, 1, `${page} has one form for ${action}: ${forms}`);
    assert.match(own[0], /method="post"/i, page);
    assert.ok(forms.every((f) => /method="post"/i.test(f)), `${page} has a form that would use the address`);
  }
});

test("a copy that fails is said on screen, with text that can be selected", () => {
  // Text inside a button cannot be selected in every browser, so the message sits after it.
  assert.match(read("out/index.html"), /aria-label="Copy [^>]*>(?:(?!<\/button>)[^])*<\/button><span[^>]*aria-live="polite"/);
  const source = read("components/copy-command.tsx");
  assert.match(source, /Could not copy\. Select the text instead:/);
  assert.match(source, /<code className="[^"]*select-all[^"]*">\{command\}<\/code>/);
});
