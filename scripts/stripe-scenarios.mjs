// Every Stripe billing case the entitlement must answer right, run in the sandbox on test clocks.
//   npm run stripe:scenario            all scenarios, asserted, clocks deleted (part of check:entitlement)
//   npm run stripe:scenario -- <name>  set up one scenario and keep it, to poke at by hand
// The table lives in test/fixtures.json (stripe.scenarios): card, follow-up steps, expected status and entitlement.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { entitlement } from '../worker.mjs';
import fixtures from '../test/fixtures.json' with { type: 'json' };
const F = fixtures.stripe;

const fromKeychain = () => {
  try {
    return execFileSync('security', ['find-generic-password', '-s', 'ringosec-stripe-sandbox', '-a', 'STRIPE_SECRET_KEY', '-w'], { encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
};
const key = process.env.STRIPE_SECRET_KEY || fromKeychain();
assert.match(key, /^(sk|rk)_test_/, 'no sandbox key: security add-generic-password -s ringosec-stripe-sandbox -a STRIPE_SECRET_KEY -w');

const api = async (path, params, method = params ? 'POST' : 'GET') => {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: { authorization: `Bearer ${key}` },
    body: params ? new URLSearchParams(params) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`${path}: ${json.error?.message}`);
  return json;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (what, fn, ms = 120_000) => {
  for (const end = Date.now() + ms; ; await sleep(3000)) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
  }
};

const price = (await api(`prices?lookup_keys[]=${F.priceLookupKey}&active=true`)).data[0];
assert.ok(price, `no active price with lookup_key ${F.priceLookupKey}`);
const env = { STRIPE_SECRET_KEY: key, STRIPE_PRICE: price.id };

const advance = async (clock, days) => {
  const c = await api(`test_helpers/test_clocks/${clock}`);
  await api(`test_helpers/test_clocks/${clock}/advance`, { frozen_time: String(c.frozen_time + days * 86400 + 3600) });
  await until(`clock ${clock}`, async () => (await api(`test_helpers/test_clocks/${clock}`)).status === 'ready');
};

const steps = {
  'renewal-card-fails': async ({ customer, sub }) => {
    const pm = await api(`payment_methods/pm_card_chargeCustomerFail/attach`, { customer });
    await api(`customers/${customer}`, { 'invoice_settings[default_payment_method]': pm.id });
    await api(`subscriptions/${sub}`, { default_payment_method: pm.id });
  },
  'advance-1-month': ({ clock }) => advance(clock, 31),
  'cancel-now': ({ sub }) => api(`subscriptions/${sub}`, undefined, 'DELETE'),
  'cancel-at-period-end': ({ sub }) => api(`subscriptions/${sub}`, { cancel_at_period_end: 'true' }),
  'set-repos-5': async ({ sub }) => {
    const s = await api(`subscriptions/${sub}`);
    await api(`subscriptions/${sub}`, { 'items[0][id]': s.items.data[0].id, 'items[0][quantity]': '5' });
  },
};

// Sets the scenario up and returns where it lives. Payment failures leave an incomplete subscription, not an error.
export async function setUp(s) {
  const org = `${F.scenarioOrgPrefix}-${s.name}-${Date.now().toString(36)}`;
  const clock = (await api('test_helpers/test_clocks', { frozen_time: String(Math.floor(Date.now() / 1000)), name: org })).id;
  const customer = (await api('customers', { name: `Scenario ${s.name}`, test_clock: clock, 'metadata[github_org]': org })).id;
  let pm;
  try {
    pm = (await api(`payment_methods/${s.card}/attach`, { customer })).id;
  } catch (e) {
    return { org, clock, customer, refused: e.message }; // the card never reaches a subscription
  }
  await api(`customers/${customer}`, { 'invoice_settings[default_payment_method]': pm });
  const sub = (await api('subscriptions', {
    customer, 'items[0][price]': price.id, 'items[0][quantity]': '3', 'metadata[github_org]': org, payment_behavior: 'allow_incomplete',
  })).id;
  const at = { org, clock, customer, sub };
  for (const step of s.then ?? []) await steps[step](at);
  return at;
}

export async function run(s) {
  const at = await setUp(s);
  try {
    const status = at.refused ? 'refused' : (await api(`subscriptions/${at.sub}`)).status;
    assert.equal(status, s.status, `${s.name}: Stripe left the subscription ${status}, expected ${s.status}`);
    // Search lags new objects: wait until it sees this subscription in its final status, then ask the worker.
    const q = new URLSearchParams({ query: `metadata['github_org']:'${at.org}'` });
    if (!at.refused) await until(`search to index ${at.org}`, async () => (await api(`subscriptions/search?${q}`)).data.some((x) => x.status === s.status));
    assert.deepEqual(await entitlement(env, at.org), { org: at.org, active: s.entitled, repos: s.entitled ? s.repos : 0 }, s.name);
    return `ok: ${s.name} → ${status}, entitled ${s.entitled}`;
  } finally {
    await api(`test_helpers/test_clocks/${at.clock}`, undefined, 'DELETE'); // removes its customer and subscription too
  }
}

const isMain = process.argv[1]?.endsWith('stripe-scenarios.mjs');
const name = isMain && process.argv[2];
if (name) {
  const s = F.scenarios.find((x) => x.name === name);
  assert.ok(s, `no scenario ${name}; one of: ${F.scenarios.map((x) => x.name).join(', ')}`);
  console.log(await setUp(s), '\nkept: delete with', `stripe test_helpers test_clocks delete <clock>`);
} else {
  const results = await Promise.allSettled(F.scenarios.map(run));
  results.forEach((r, i) => console.log(r.status === 'fulfilled' ? r.value : `FAIL: ${F.scenarios[i].name}: ${r.reason.message}`));
  if (results.some((r) => r.status === 'rejected')) process.exit(1);
}
