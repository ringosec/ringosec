// One runnable check: the entitlement answer is right for a subscribed and an unsubscribed org,
// against the Stripe sandbox. Needs STRIPE_SECRET_KEY (test mode only).  npm run check:entitlement
import assert from 'node:assert/strict';
import { entitlement } from '../worker.mjs';

const key = process.env.STRIPE_SECRET_KEY ?? '';
assert.match(key, /^(sk|rk)_test_/, 'put a sandbox key in .dev.vars: STRIPE_SECRET_KEY=sk_test_...');

const api = async (path, params) => {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: params ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${key}` },
    body: params ? new URLSearchParams(params) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`${path}: ${json.error?.message}`);
  return json;
};

const SUBSCRIBED = 'ringosec-check-subscribed', UNSUBSCRIBED = 'ringosec-check-unsubscribed', REPOS = 3;
const price = (await api('prices?lookup_keys[]=ringosec_team_monthly&active=true')).data[0];
assert.ok(price, 'no active price with lookup_key ringosec_team_monthly');
const env = { STRIPE_SECRET_KEY: key, STRIPE_PRICE: price.id };

// Find-or-create the subscribed fixture (kept between runs: Stripe Search lags new objects ~1 min).
const has = await api(`customers/search?${new URLSearchParams({ query: `metadata['github_org']:'${SUBSCRIBED}'` })}`);
if (!has.data.length) {
  const c = await api('customers', { name: 'Entitlement check', 'metadata[github_org]': SUBSCRIBED, payment_method: 'pm_card_visa', 'invoice_settings[default_payment_method]': 'pm_card_visa' });
  await api('subscriptions', { customer: c.id, 'items[0][price]': price.id, 'items[0][quantity]': String(REPOS), 'metadata[github_org]': SUBSCRIBED });
  console.log('created fixture subscription; waiting for Stripe Search to index it');
}

let yes;
for (let i = 0; i < 24; i++) {
  yes = await entitlement(env, SUBSCRIBED);
  if (yes.active) break;
  await new Promise((r) => setTimeout(r, 5000));
}
assert.deepEqual(yes, { org: SUBSCRIBED, active: true, repos: REPOS });
assert.deepEqual(await entitlement(env, UNSUBSCRIBED), { org: UNSUBSCRIBED, active: false, repos: 0 });
console.log(`ok: ${SUBSCRIBED} active with ${REPOS} repos; ${UNSUBSCRIBED} not active`);
