// The post reader and the RSS feed, against posts planted in a temp folder.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { feed, readPosts } from "../app/blog/posts.ts";

const post = (title, date) =>
  `---\ntitle: ${title}\ndescription: D: with a colon\ndate: ${date}\nauthor: A\napproved: Ofri ${date}\n---\n\n| a |\n|---|\n| 1 |\n`;

test("no posts folder means no posts and an empty feed", () => {
  assert.deepEqual(readPosts("/nonexistent"), []);
  assert.doesNotMatch(feed([]), /<item>/);
});

test("reads front matter, renders tables, newest first, escapes the feed", () => {
  const dir = mkdtempSync(join(tmpdir(), "blog-"));
  try {
    writeFileSync(join(dir, "old.md"), post("Old", "2026-01-01"));
    writeFileSync(join(dir, "new.md"), post("A <b> & c", "2026-02-02"));
    const posts = readPosts(dir);
    assert.deepEqual(posts.map((p) => p.slug), ["new", "old"]);
    assert.equal(posts[0].description, "D: with a colon");
    assert.match(posts[0].html, /<table>/);
    const xml = feed(posts);
    assert.match(xml, /<title>A &lt;b&gt; &amp; c<\/title>/);
    assert.match(xml, /<link>https:\/\/ringosec\.com\/blog\/old<\/link>/);
    assert.match(xml, /<pubDate>Thu, 01 Jan 2026 00:00:00 GMT<\/pubDate>/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
