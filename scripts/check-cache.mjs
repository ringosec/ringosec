// The KV cache is optional: a failed read or write (the free plan caps writes per day) must not fail the entitlement answer.
import assert from 'node:assert/strict';
import worker from '../worker.mjs';

globalThis.fetch = async () => Response.json({ data: [{ status: 'active', items: { data: [{ quantity: 3 }] } }] });
const fail = async () => { throw new Error('KV quota exceeded'); };
for (const [name, CACHE] of Object.entries({ write: { get: async () => null, put: fail }, read: { get: fail, put: async () => {} } })) {
  const res = await worker.fetch(new Request('https://ringosec.com/api/entitlement?org=acme'), { STRIPE_SECRET_KEY: 'unused', CACHE });
  assert.equal(res.status, 200, `a failed KV ${name} answered ${res.status}`);
  assert.deepEqual(await res.json(), { org: 'acme', active: true, repos: 3 });
}
console.log('cache: ok');
