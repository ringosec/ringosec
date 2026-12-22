// Runs worker.mjs under `wrangler dev` (local D1 + KV, no Cloudflare login) and checks each free service:
//   Cron Trigger -> D1 status rows -> /api/status;  KV entitlement cache;  Turnstile rejects a failed token;
//   /admin refuses without a Cloudflare Access token and accepts one signed by a local stand-in issuer.
// Needs the Stripe sandbox key (keychain or STRIPE_SECRET_KEY, test mode only) and a built ./out.
//   npm run check:cloudflare
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const key = process.env.STRIPE_SECRET_KEY
  || execFileSync('security', ['find-generic-password', '-s', 'ringosec-stripe-sandbox', '-a', 'STRIPE_SECRET_KEY', '-w'], { encoding: 'utf8' }).trim();
assert.match(key, /^(sk|rk)_test_/, 'no sandbox key: security add-generic-password -s ringosec-stripe-sandbox -a STRIPE_SECRET_KEY -w');

const port = 8799;
const base = `http://127.0.0.1:${port}`;
const state = mkdtempSync(join(tmpdir(), 'ringosec-wrangler-'));
const wrangler = ['--yes', 'wrangler@4'];
const run = (args) => execFileSync('npx', [...wrangler, ...args], { stdio: 'inherit' });

// A stand-in for Cloudflare Access: publishes the public half of a key made for this run.
const rsa = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
const pair = await crypto.subtle.generateKey(rsa, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'local' };
const access = createServer((_req, res) => res.end(JSON.stringify({ keys: [jwk] })));
await new Promise((done) => access.listen(0, '127.0.0.1', done));
const issuer = `http://127.0.0.1:${access.address().port}`;
const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const token = async (aud) => {
  const data = `${b64({ alg: 'RS256', kid: 'local' })}.${b64({ iss: issuer, aud: [aud], exp: Math.floor(Date.now() / 1000) + 600 })}`;
  return `${data}.${Buffer.from(await crypto.subtle.sign(rsa.name, pair.privateKey, new TextEncoder().encode(data))).toString('base64url')}`;
};

// Turnstile's documented always-fail test secret: checkout must answer 403.
const env = { ...process.env, CLOUDFLARE_INCLUDE_PROCESS_ENV: 'true', STRIPE_SECRET_KEY: key, TURNSTILE_SECRET: '2x0000000000000000000000000000000AA', ACCESS_TEAM_URL: issuer, ACCESS_AUD: 'local-check' };
run(['d1', 'migrations', 'apply', 'DB', '--local', '--persist-to', state]);
const dev = spawn('npx', [...wrangler, 'dev', '--local', '--port', String(port), '--persist-to', state], { env, stdio: 'ignore', detached: true });
try {
  for (let i = 0; ; i++) {
    try { await fetch(base); break; } catch { assert(i < 120, 'wrangler dev did not start'); await new Promise((r) => setTimeout(r, 500)); }
  }

  // Cron Trigger -> D1 -> /api/status
  assert.equal((await fetch(`${base}/cdn-cgi/handler/scheduled?cron=*/15+*+*+*+*`)).status, 200);
  const status = await (await fetch(`${base}/api/status`)).json();
  for (const name of ['site', 'entitlement', 'checkout']) assert.equal(status.components[name]?.ok, true, `${name}: ${JSON.stringify(status)}`);
  assert.ok(status.checked, 'checked is set');
  console.log('ok   cron probe -> D1 -> /api/status');

  // KV: the second answer comes from the cache, identical to the first.
  const ent = () => fetch(`${base}/api/entitlement?org=ringosec-status-probe`).then((r) => r.json());
  const first = await ent();
  assert.equal(first.active, false);
  assert.deepEqual(await ent(), first);
  console.log('ok   entitlement via KV cache');

  // Turnstile
  const res = await fetch(`${base}/api/checkout`, { method: 'POST', body: new URLSearchParams({ org: 'acme', repos: '1' }), redirect: 'manual' });
  assert.equal(res.status, 403, `checkout with a failed Turnstile token answered ${res.status}`);
  console.log('ok   turnstile blocks a failed token');

  // Feedback board: the real D1 tables, rate limit binding and human check behind /api/feedback.
  const list = await fetch(`${base}/api/feedback`);
  assert.equal(list.status, 200);
  assert.deepEqual(await list.json(), { posts: [] });
  const send = (path, method, body) => fetch(`${base}/api/feedback${path}`, { method, body, headers: { origin: base } });
  const blocked = await send('', 'POST', new URLSearchParams({ kind: 'idea', title: 'From the check', body: 'Never stored: the token fails.' }));
  assert.equal(blocked.status, 403, `feedback with a failed Turnstile token answered ${blocked.status}`);
  const votes = await Promise.all(Array.from({ length: 12 }, () => send('/1/vote', 'PUT')));
  assert.deepEqual([...new Set(votes.map((r) => r.status))].sort(), [404, 429], 'votes on a missing post are refused, then rate limited');
  console.log('ok   feedback: list, human check, rate limit');

  // Desk: public forms keep the human check; the private page wants a token for this audience.
  for (const [path, form] of [['support', { email: 'dev@example.com', body: 'Never stored: the token fails.' }], ['survey', { page: '/help/privacy', answer: 'no' }]]) {
    const res = await fetch(`${base}/api/${path}`, { method: 'POST', body: new URLSearchParams(form), headers: { origin: base } });
    assert.equal(res.status, 403, `${path} with a failed Turnstile token answered ${res.status}`);
  }
  console.log('ok   support and survey: human check');

  const open = (path, jwt) => fetch(`${base}${path}`, { headers: jwt ? { 'cf-access-jwt-assertion': jwt } : {}, redirect: 'manual' });
  for (const path of ['/admin', '/admin.html', '/admin.txt', '/admin/api/overview']) {
    assert.equal((await open(path)).status, 403, `${path} without a token`);
    assert.equal((await open(path, await token('someone-else'))).status, 403, `${path} with another app's token`);
  }
  const good = await token('local-check');
  const page = await open('/admin', good);
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('cache-control'), 'no-store');
  const overview = await open('/admin/api/overview', good);
  assert.equal(overview.status, 200);
  assert.deepEqual((await overview.json()).messages, []);
  console.log('ok   admin: refused without a token, accepted with the local issuer');
} finally {
  process.kill(-dev.pid, 'SIGTERM');
  access.close();
  rmSync(state, { recursive: true, force: true });
}
