// One runnable check against the Stripe sandbox: checkout opens a Team session for the org, and the
// entitlement answer is right for a subscribed and an unsubscribed org (test card pm_card_visa). Needs STRIPE_SECRET_KEY (test mode only).  npm run check:entitlement
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { checkout, entitlement } from '../worker.mjs';
import fixtures from '../test/fixtures.json' with { type: 'json' };
const F = fixtures.stripe;

// The key lives in the macOS keychain, never in a file: see foundation/strategy/billing.md "Where the keys live".
const fromKeychain = () => {
  try {
    return execFileSync('security', ['find-generic-password', '-s', 'ringosec-stripe-sandbox', '-a', 'STRIPE_SECRET_KEY', '-w'], { encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
};
const key = process.env.STRIPE_SECRET_KEY || fromKeychain();
assert.match(key, /^(sk|rk)_test_/, 'no sandbox key: security add-generic-password -s ringosec-stripe-sandbox -a STRIPE_SECRET_KEY -w');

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

const SUBSCRIBED = F.subscribedOrg, UNSUBSCRIBED = F.unsubscribedOrg, REPOS = F.subscribedRepos;
const price = (await api(`prices?lookup_keys[]=${F.priceLookupKey}&active=true`)).data[0];
assert.ok(price, 'no active price with lookup_key ringosec_team_monthly');
const env = { STRIPE_SECRET_KEY: key, STRIPE_PRICE: price.id, TEAM_ON_SALE: 'true' }; // the sandbox check opens checkout even while the site keeps it paused

// Find-or-create the subscribed fixture (kept between runs: Stripe Search lags new objects ~1 min).
const has = await api(`customers/search?${new URLSearchParams({ query: `metadata['github_org']:'${SUBSCRIBED}'` })}`);
if (!has.data.length) {
  const c = await api('customers', { name: 'Entitlement check', 'metadata[github_org]': SUBSCRIBED, payment_method: F.testPaymentMethod, 'invoice_settings[default_payment_method]': F.testPaymentMethod });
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

// Checkout: the form opens a subscription session tagged with the org; bad input never reaches Stripe.
const form = (org, repos) => { const f = new FormData(); f.set('org', org); f.set('repos', repos); return f; };
const site = new URL('https://ringosec.com/');
const res = await checkout(env, site, form(F.checkoutOrg.toUpperCase(), '2'));
assert.equal(res.status, 303);
const id = res.headers.get('location').match(/\/(cs_test_[A-Za-z0-9]+)/)?.[1];
assert.ok(id, `checkout did not redirect to a sandbox session: ${res.headers.get('location')}`);
const session = await api(`checkout/sessions/${id}?expand[]=line_items`);
assert.equal(session.mode, 'subscription');
assert.equal(session.metadata.github_org, F.checkoutOrg);
assert.equal(session.line_items.data[0].quantity, 2);
assert.equal(session.line_items.data[0].price.id, price.id);
await api(`checkout/sessions/${id}/expire`, {});
for (const [org, repos] of F.badCheckoutInputs) {
  assert.equal((await checkout(env, site, form(org, repos))).status, 400, `${org}/${repos} should be refused`);
}
console.log('ok: checkout opens a 2-repo Team session for ringosec-check; bad input refused');
