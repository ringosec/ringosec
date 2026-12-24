// ringosec.com: static site, plus two billing routes. No database: Stripe is the record.
// ponytail: the subscription's metadata.github_org is the entitlement; Stripe Search finds it.
// Search can lag a new subscription by about a minute. Add a webhook + KV only if that matters.
//
// POST /api/checkout  form: org, repos  -> 303 to Stripe Checkout (Team plan, quantity = private repos)
//                     503 until TEAM_ON_SALE=true
// GET  /api/entitlement?org=<github-org> -> { org, active, repos }
// Manage billing is Stripe's Customer Portal login page: a plain link on the site, no route here.
// /ingest/*  PostHog reverse proxy: same-origin, so blockers that drop *.posthog.com don't drop our funnel.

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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/ingest/')) return ingest(request, url);
    try {
      if (url.pathname === '/api/checkout' && request.method === 'POST') {
        return await checkout(env, url, await request.formData());
      }
      if (url.pathname === '/api/entitlement' && request.method === 'GET') {
        const org = (url.searchParams.get('org') ?? '').toLowerCase();
        if (!ORG.test(org)) return Response.json({ error: 'org must be a GitHub organization name' }, { status: 400 });
        return Response.json(await entitlement(env, org), { headers: { 'cache-control': 'public, max-age=300' } });
      }
    } catch (e) {
      console.error(e);
      return Response.json({ error: 'billing is unavailable, try again shortly' }, { status: 502 });
    }
    return env.ASSETS.fetch(request);
  },
};
