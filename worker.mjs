// ringosec.com: static site, plus billing and status routes. Stripe is the billing record.
// ponytail: the subscription's metadata.github_org is the entitlement; Stripe Search finds it.
// Search can lag a new subscription by about a minute. Add a webhook only if that matters.
//
// Cloudflare free services, each with one job (bindings in wrangler.jsonc):
//   CACHE (KV)   entitlement answers for 5 minutes, so a busy CI fleet costs one Stripe call per org.
//   DB (D1)      status components and incidents, written by the Cron Trigger below.
//   Cron         every 15 minutes: probe the site and APIs in-process, record changes in DB.
//   Turnstile    on checkout, only when TURNSTILE_SECRET is set (see TESTING.md for test keys).
//   Rate limit   FEEDBACK_LIMIT, 5 posts or votes a minute per visitor.
//
// POST /api/checkout  form: org, repos  -> 303 to Stripe Checkout (Team plan, quantity = private repos)
//                     503 until TEAM_ON_SALE=true
// GET  /api/entitlement?org=<github-org> -> { org, active, repos }
// GET  /api/status                       -> { checked, components, incidents } for ringosec.com/status
// /api/feedback  the feedback board: packages/feedback/api.mjs
// Manage billing is Stripe's Customer Portal login page: a plain link on the site, no route here.
// POST /api/support, /api/survey      support messages and help-article answers: packages/desk/api.mjs
// /admin, /admin/api/*                the private page, behind Cloudflare Access: packages/desk/admin.mjs
// Alerts (packages/desk/notify.mjs)   email the owner about new messages, posts and outages; off until EMAIL + ALERT_TO.
// /ingest/*  PostHog reverse proxy: same-origin, so blockers that drop *.posthog.com don't drop our funnel.

// By path, not package name: check-claims and check-cache import this file in CI without an install.
import { feedback } from './packages/feedback/api.mjs';
import { admin } from './packages/desk/admin.mjs';
import { desk } from './packages/desk/api.mjs';
import { notify } from './packages/desk/notify.mjs';

const ORG = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/; // GitHub org/user name rules

async function stripe(env, path, params) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: params ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: params ? new URLSearchParams(params) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`stripe ${path}: ${json.error?.message ?? res.status}`);
  return json;
}

export async function cachedEntitlement(env, org) {
  // The cache is optional: a KV error is logged, and Stripe still answers.
  const hit = await env.CACHE?.get(`ent:${org}`, 'json').catch(console.error);
  if (hit) return hit;
  const fresh = await entitlement(env, org);
  // ponytail: KV free tier is ~1k writes/day; past that, swap to caches.default (no write cap).
  await env.CACHE?.put(`ent:${org}`, JSON.stringify(fresh), { expirationTtl: 300 }).catch(console.error);
  return fresh;
}

export async function entitlement(env, org) {
  // `org` is validated against ORG, so it cannot break out of the quoted search value.
  // Search can't mix AND with OR, so filter status here. past_due stays entitled while Stripe retries the card.
  const query = `metadata['github_org']:'${org}'`;
  const found = await stripe(env, `subscriptions/search?${new URLSearchParams({ query })}`);
  const data = found.data.filter((s) => s.status === 'active' || s.status === 'past_due');
  const repos = data.reduce((n, s) => n + s.items.data.reduce((m, i) => m + (i.quantity ?? 0), 0), 0);
  return { org, active: data.length > 0, repos };
}

// PostHog's documented Cloudflare proxy: static assets from the assets host, the rest from the API host.
export function ingest(request, url) {
  const host = url.pathname.startsWith('/ingest/static/') ? 'us-assets.i.posthog.com' : 'us.i.posthog.com';
  const headers = new Headers(request.headers);
  headers.delete('cookie'); // our cookies are none of PostHog's business
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) headers.set('x-forwarded-for', ip); // geo lookup; the project anonymizes IPs after that
  return fetch(`https://${host}${url.pathname.slice('/ingest'.length)}${url.search}`, {
    method: request.method,
    headers,
    body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
  });
}

// Fail-open when TURNSTILE_SECRET is unset, so local and sandbox runs need no widget.
// ponytail: once the real widget is live, make a missing secret fail closed in production.
export async function human(env, form, ip) {
  if (!env.TURNSTILE_SECRET) return true;
  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: String(form.get('cf-turnstile-response') ?? '') });
  if (ip) body.set('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  return (await res.json()).success === true;
}

export async function checkout(env, url, form) {
  const org = String(form.get('org') ?? '').trim().toLowerCase();
  const repos = Number(form.get('repos') ?? 1);
  if (!ORG.test(org) || !Number.isInteger(repos) || repos < 1 || repos > 1000) {
    return new Response('Enter your GitHub organization and the number of private repos (1 to 1000).', { status: 400 });
  }
  // Nothing Team promises is built yet, so nothing is sold. Set TEAM_ON_SALE=true when it ships.
  if (env.TEAM_ON_SALE !== 'true') return new Response('The Team plan is not on sale yet.', { status: 503 });
  const session = await stripe(env, 'checkout/sessions', {
    mode: 'subscription',
    'line_items[0][price]': env.STRIPE_PRICE,
    'line_items[0][quantity]': String(repos),
    'line_items[0][adjustable_quantity][enabled]': 'true',
    'line_items[0][adjustable_quantity][minimum]': '1',
    'line_items[0][adjustable_quantity][maximum]': '1000',
    'automatic_tax[enabled]': 'true',
    'tax_id_collection[enabled]': 'true',
    'subscription_data[metadata][github_org]': org,
    'metadata[github_org]': org,
    success_url: `${url.origin}/?subscribed=${org}#pricing`,
    cancel_url: `${url.origin}/#pricing`,
  });
  return Response.redirect(session.url, 303);
}

// In-process probes: they miss DNS and edge outages; an outside probe (status.yml) covers those.
const probes = {
  site: async (env) => { const r = await env.ASSETS.fetch('https://ringosec.com/'); if (r.status !== 200) throw new Error(`/ answered HTTP ${r.status}`); },
  entitlement: async (env) => { const e = await entitlement(env, 'ringosec-status-probe'); if (e.active !== false) throw new Error('probe org is entitled'); },
  checkout: async (env) => {
    const r = await checkout(env, new URL('https://ringosec.com/api/checkout'), new URLSearchParams({ org: '-bad', repos: '1' }));
    if (r.status !== 400) throw new Error(`/api/checkout answered HTTP ${r.status}, expected 400`);
  },
};

export async function probe(env, now = new Date().toISOString()) {
  const rows = (await env.DB.prepare('SELECT name, ok FROM components').all()).results;
  const was = Object.fromEntries(rows.map((r) => [r.name, !!r.ok]));
  const writes = [];
  const alerts = [];
  for (const [name, check] of Object.entries(probes)) {
    let error = '';
    try { await check(env); } catch (e) { error = String(e.message).slice(0, 200); }
    const ok = !error;
    if (was[name] === ok) { writes.push(env.DB.prepare('UPDATE components SET checked = ? WHERE name = ?').bind(now, name)); continue; }
    // A component seen for the first time and healthy is not news.
    if (was[name] !== undefined || !ok) alerts.push(`${name} ${ok ? 'recovered' : 'is down'}`);
    writes.push(env.DB.prepare('INSERT OR REPLACE INTO components (name, ok, since, checked) VALUES (?, ?, ?, ?)').bind(name, ok ? 1 : 0, now, now));
    writes.push(ok
      ? env.DB.prepare('UPDATE incidents SET resolved = ? WHERE component = ? AND resolved IS NULL').bind(now, name)
      : env.DB.prepare('INSERT INTO incidents (component, started, detail) VALUES (?, ?, ?)').bind(name, now, error));
  }
  await env.DB.batch(writes);
  await Promise.all(alerts.map((subject) => notify(env, subject)));
}

export async function status(env) {
  const [c, i] = await env.DB.batch([
    env.DB.prepare('SELECT name, ok, since, checked FROM components'),
    env.DB.prepare('SELECT component, started, resolved, detail FROM incidents ORDER BY started DESC LIMIT 50'),
  ]);
  const components = Object.fromEntries(c.results.map((r) => [r.name, { ok: !!r.ok, since: r.since }]));
  const checked = c.results.reduce((m, r) => (r.checked > m ? r.checked : m), '');
  return { checked, components, incidents: i.results };
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(probe(env));
  },

  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/ingest/')) return ingest(request, url);
    if (/^\/api\/feedback(\/|$)/.test(url.pathname)) {
      const response = await feedback(request, env, human);
      // Only a new post answers 201; votes use PUT and DELETE.
      if (response.status === 201) {
        // The first ten waiting are worth an email; more than that is a flood, and the page shows it.
        const sent = env.DB.prepare("SELECT COUNT(*) AS n FROM feedback_posts WHERE status = 'pending'").bind().first()
          .then(({ n }) => n <= 10 && notify(env, 'New feedback post waiting for review'))
          .catch((error) => console.error('alert not sent:', error?.message));
        if (ctx?.waitUntil) ctx.waitUntil(sent); else await sent;
      }
      return response;
    }
    if (url.pathname === '/api/support' || url.pathname === '/api/survey') return desk(request, env, human, ctx);
    if (/^\/admin([./]|$)/.test(url.pathname)) return admin(request, env);
    try {
      if (url.pathname === '/api/checkout' && request.method === 'POST') {
        const form = await request.formData();
        if (!(await human(env, form, request.headers.get('cf-connecting-ip')))) {
          return new Response('Could not verify you are human. Go back and try again.', { status: 403 });
        }
        return await checkout(env, url, form);
      }
      if (url.pathname === '/api/status' && request.method === 'GET') {
        return Response.json(await status(env), { headers: { 'cache-control': 'public, max-age=60' } });
      }
      if (url.pathname === '/api/entitlement' && request.method === 'GET') {
        const org = (url.searchParams.get('org') ?? '').toLowerCase();
        if (!ORG.test(org)) return Response.json({ error: 'org must be a GitHub organization name' }, { status: 400 });
        return Response.json(await cachedEntitlement(env, org), { headers: { 'cache-control': 'public, max-age=300' } });
      }
    } catch (e) {
      console.error(e);
      return Response.json({ error: 'billing is unavailable, try again shortly' }, { status: 502 });
    }
    return env.ASSETS.fetch(request);
  },
};
