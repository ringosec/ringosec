// Status probes for ringosec.com/status. No secret: anyone can run it.
//   node scripts/status.mjs [status.json]    exits 1 when any probe is down; SITE=<url> to point elsewhere.
// With a file, records state and incidents there (written when something changed, plus once a day).
// SCAN=success|failure is the outcome of running ringosec/scan@v1 in .github/workflows/status.yml;
// without it (locally) the Action is not probed.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const site = process.env.SITE || 'https://ringosec.com';
const file = process.argv[2];
const get = (path, init) => fetch(new URL(path, site), { redirect: 'manual', signal: AbortSignal.timeout(15_000), ...init });
async function expect(path, status, init) {
  const res = await get(path, init);
  if (res.status !== status) throw new Error(`${path} answered HTTP ${res.status}, expected ${status}`);
  return res;
}

const probes = {
  site: () => expect('/', 200),
  // Stripe is reached: an org that never subscribed is not active.
  entitlement: async () => {
    const body = await (await expect('/api/entitlement?org=ringosec-status-probe', 200)).json();
    if (body.active !== false) throw new Error(`/api/entitlement answered ${JSON.stringify(body).slice(0, 100)}`);
  },
  // ponytail: bad input only, so nothing is created in the live Stripe account. Proves the route
  // answers; a real Checkout Session is covered by the sandbox check, not here.
  checkout: () => expect('/api/checkout', 400, { method: 'POST', body: new URLSearchParams({ org: '-bad', repos: '1' }) }),
};

// '' = up, otherwise what failed. One retry, so a single dropped request does not open an incident.
async function run(probe) {
  for (let attempt = 0; ; attempt++) {
    try { await probe(); return ''; } catch (e) {
      if (attempt) return String(e.cause?.code ?? e.message).slice(0, 200);
      await new Promise((r) => setTimeout(r, 5_000));
    }
  }
}

const results = {};
for (const [name, probe] of Object.entries(probes)) results[name] = await run(probe);
if (process.env.SCAN) results.scan = process.env.SCAN === 'success' ? '' : `ringosec/scan@v1 step: ${process.env.SCAN}`;

const now = new Date().toISOString();
const data = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { components: {}, incidents: [] };
let changed = false;
for (const [name, error] of Object.entries(results)) {
  const ok = !error;
  console.log(`${ok ? 'up  ' : 'DOWN'} ${name}${ok ? '' : `: ${error}`}`);
  if (data.components[name]?.ok === ok) continue;
  changed = true;
  data.components[name] = { ok, since: now };
  if (!ok) data.incidents.unshift({ component: name, started: now, resolved: null, detail: error });
  else for (const i of data.incidents) if (i.component === name && !i.resolved) i.resolved = now;
}
// Daily write keeps the page's "last recorded" fresh without a commit every 15 minutes.
if (file && (changed || data.checked?.slice(0, 10) !== now.slice(0, 10))) {
  data.checked = now;
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}
process.exitCode = Object.values(results).some(Boolean) ? 1 : 0;
