// Plants bad posts and pages in a copy of the site; the claims check must refuse each one.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const site = fileURLToPath(new URL("..", import.meta.url));
const post = (extra = "", approved = "approved: Ofri 2026-12-23\n") =>
  `---\ntitle: T\ndescription: D\ndate: 2026-12-23\nauthor: A\n${approved}---\n\nBody ${extra}\n`;

const run = (path, text) => {
  const root = mkdtempSync(join(tmpdir(), "claims-"));
  try {
    cpSync(join(site, "app"), join(root, "app"), { recursive: true });
    mkdirSync(join(root, "content/blog"), { recursive: true });
    mkdirSync(join(root, "app/new"), { recursive: true });
    writeFileSync(join(root, path), text);
    const out = spawnSync(process.execPath, [join(site, "scripts/check-claims.mjs")], {
      env: { ...process.env, SITE_ROOT: root }, encoding: "utf8",
    });
    return { code: out.status, err: out.stderr };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

test("an approved post passes", () => assert.deepEqual(run("content/blog/a.md", post()), { code: 0, err: "" }));

for (const [name, path, text, want] of [
  ["unapproved post", "content/blog/a.md", post("", ""), /needs "approved/],
  ["approval without a date", "content/blog/a.md", post("", "approved: yes\n"), /needs "approved/],
  ["empty field", "content/blog/a.md", post().replace("title: T", "title:"), /no title/],
  ["approval outside the front matter", "content/blog/a.md", post("\napproved: Ofri 2026-12-23", ""), /needs "approved/],
  ["HTML comment", "content/blog/a.md", post("<!-- note -->"), /HTML comment/],
  ["unbuilt claim in a post", "content/blog/a.md", post("It opens one fix pull request."), /not built/],
  ["unbuilt claim on a new page", "app/new/page.tsx", "Why teams trust us", /teams trust/],
])
  test(`refuses: ${name}`, () => {
    const { code, err } = run(path, text);
    assert.equal(code, 1);
    assert.match(err, want);
  });
