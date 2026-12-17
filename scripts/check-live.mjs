// One runnable check of the live site and its third parties, with no secret: anyone (agent, runner)
// can run it.  npm run check:live   (SITE=https://preview.example to point it elsewhere)
import assert from 'node:assert/strict';
import fixtures from '../test/fixtures.json' with { type: 'json' };
const { live } = fixtures;
const site = process.env.SITE || fixtures.site;
const get = (path, init) => fetch(new URL(path, site), { redirect: 'manual', ...init });

// Cloudflare: http goes to https, probe paths are blocked by the WAF.
const http = await get(site.replace('https:', 'http:'));
assert.equal(http.status, 301, 'Always Use HTTPS is off');
for (const path of live.probePaths) assert.equal((await get(path)).status, 403, `WAF lets ${path} through`);

// Headers: CSP allows exactly the outside hosts we use.
const csp = (await get('/')).headers.get('content-security-policy') ?? '';
for (const host of live.cspMustAllow) assert.ok(csp.includes(host), `CSP is missing ${host}`);

// Stripe (live key): entitlement reads subscriptions; an unknown org is not active.
const ent = await get(`/api/entitlement?org=${live.smokeOrg}`);
assert.equal(ent.status, 200, 'entitlement failed: is STRIPE_SECRET_KEY set on the Worker?');
assert.deepEqual(await ent.json(), { org: live.smokeOrg, active: false, repos: 0 });

// Checkout refuses bad input before it reaches Stripe (no session is created, nothing is charged).
const bad = await get('/api/checkout', { method: 'POST', body: new URLSearchParams({ org: '-bad', repos: '1' }) });
assert.equal(bad.status, 400);

console.log(`ok: ${site} https, WAF, CSP, entitlement and checkout input checks`);
