'use client';
// ringosec.com/status. Data: status.json on the repo's `status` branch, written by
// .github/workflows/status.yml. Read from GitHub, not from this site, so a new result needs no deploy.
import { useEffect, useState } from 'react';

const SOURCE = 'https://raw.githubusercontent.com/ringosec/ringosec/status/status.json';
const RUNS = 'https://github.com/ringosec/ringosec/actions/workflows/status.yml';
const NAMES: Record<string, string> = {
  site: 'ringosec.com',
  entitlement: 'Entitlement API (/api/entitlement)',
  checkout: 'Checkout API (/api/checkout)',
  scan: 'GitHub Action (ringosec/scan@v1)',
};

type Status = {
  checked: string;
  components: Record<string, { ok: boolean; since: string }>;
  incidents: { component: string; started: string; resolved: string | null; detail: string }[];
};

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function StatusPage() {
  const [data, setData] = useState<Status | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch(SOURCE, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setData, () => setFailed(true));
  }, []);

  const down = data ? Object.entries(data.components).filter(([, c]) => !c.ok) : [];
  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-5 py-16">
      <title>Status · Ringo Security</title>
      <a href="/" className="text-sm text-muted-foreground hover:text-foreground">← ringosec.com</a>
      <h1 className="mt-6 text-3xl font-bold tracking-tight">Status</h1>
      <p role="status" className="mt-4 text-lg">
        {failed ? 'Could not load the status data.' : !data ? 'Loading…' : down.length ? `${down.length} part${down.length > 1 ? 's' : ''} down` : 'All systems working'}
      </p>
      {data && (
        <>
          <ul className="mt-8 divide-y divide-white/10 rounded-xl border border-white/10">
            {Object.entries(data.components).map(([name, c]) => (
              <li key={name} className="flex items-center justify-between gap-4 px-4 py-3">
                <span>{NAMES[name] ?? name}</span>
                <span className={c.ok ? 'text-emerald-400' : 'text-red-400'}>
                  {c.ok ? 'Working' : 'Down'} <span className="text-xs text-muted-foreground">since {when(c.since)}</span>
                </span>
              </li>
            ))}
          </ul>
          <h2 className="mt-12 text-xl font-semibold">Incident history</h2>
          {data.incidents.length ? (
            <ul className="mt-4 space-y-3 text-sm">
              {data.incidents.map((i) => (
                <li key={i.component + i.started} className="rounded-lg border border-white/10 px-4 py-3">
                  <p className="font-medium">{NAMES[i.component] ?? i.component}: {i.resolved ? 'resolved' : 'ongoing'}</p>
                  <p className="text-muted-foreground">{when(i.started)}{i.resolved ? ` to ${when(i.resolved)}` : ''}</p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">{i.detail}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">No incidents recorded.</p>
          )}
          <p className="mt-12 text-xs text-muted-foreground">
            Checked every 15 minutes by <a href={RUNS} className="underline">GitHub Actions</a>. Last recorded {when(data.checked)}.
          </p>
        </>
      )}
    </main>
  );
}
