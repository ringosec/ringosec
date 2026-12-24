// One runnable check: the PostHog snippet goes through our /ingest proxy, and the worker forwards
// /ingest to PostHog (assets host for /static, API host otherwise) without our cookies.  npm run check:posthog
// Optional arg: another checkout's root, to prove the check fails on the unfixed state.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(process.argv[2] ?? new URL('..', import.meta.url).pathname);
const layout = readFileSync(resolve(root, 'app/layout.tsx'), 'utf8');
assert.match(layout, /posthog\.init\(.*api_host:'\/ingest'/, 'layout.tsx: posthog.init must use api_host /ingest');
assert.ok(!/JSON\.stringify\([^)]*\)(?!\.replace\()/.test(layout), 'layout.tsx: a value written into script text must be escaped, or it can close the script tag');
for (const e of ['subscribe_clicked', 'checkout_completed']) assert.ok(layout.includes(e), `layout.tsx: no ${e} event`);
assert.ok(readFileSync(resolve(root, 'app/page.tsx'), 'utf8').includes('data-event="install_clicked"'), 'page.tsx: no install_clicked link');
assert.match(readFileSync(resolve(root, 'wrangler.jsonc'), 'utf8'), /run_worker_first.*"\/ingest\/\*"/, 'wrangler.jsonc: /ingest/* must reach the worker');

const { default: worker } = await import(pathToFileURL(resolve(root, 'worker.mjs')));
const seen = [];
globalThis.fetch = async (url, init) => (seen.push({ url: String(url), init }), new Response('ok'));
const env = { ASSETS: { fetch: () => new Response('asset') } };
const headers = { cookie: 'a=1', 'cf-connecting-ip': '203.0.113.7' };
await worker.fetch(new Request('https://ringosec.com/ingest/static/array.js', { headers }), env);
await worker.fetch(new Request('https://ringosec.com/ingest/e/?ver=1', { method: 'POST', headers, body: '{}' }), env);
assert.equal(seen[0]?.url, 'https://us-assets.i.posthog.com/static/array.js');
assert.equal(seen[1]?.url, 'https://us.i.posthog.com/e/?ver=1');
assert.equal(seen[1].init.method, 'POST');
assert.equal(seen[1].init.headers.get('cookie'), null, 'proxy must drop our cookies');
assert.equal(seen[1].init.headers.get('x-forwarded-for'), '203.0.113.7');
console.log('check:posthog ok');
