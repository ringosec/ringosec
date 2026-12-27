// Reads the built pages: run `npm run build` first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const out = new URL('../out/', import.meta.url);
const pages = readdirSync(out, { recursive: true }).filter((f) => f.endsWith('.html'));

test('every page starts with a link to its one main content', () => {
  assert.ok(pages.includes('index.html') && pages.includes('help.html'), 'the build has the home page and the help page');
  const wrong = pages.filter((f) => {
    // Scripts carry a copy of the page's text; only real elements count.
    const html = readFileSync(new URL(f, out), 'utf8').replace(/<script\b[\s\S]*?<\/script>/g, '');
    const first = /<(a|button|input|summary|select|textarea)\b[^>]*>/.exec(html.slice(html.indexOf('<body')))?.[0] ?? '';
    return !first.startsWith('<a ') || !first.includes('href="#main"') || html.match(/\sid="main"/g)?.length !== 1 || html.match(/<main\b/g)?.length !== 1 || !/<main\b[^>]*\sid="main"/.test(html);
  });
  assert.deepEqual(wrong, []);
});

// The built status page only holds its loading state, so the loaded one is checked in the source.
test('the loaded status page is a place to skip to', () => {
  const page = readFileSync(new URL('../app/(portal)/status/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /<StatusTemplate\s+id="main"/);
});
