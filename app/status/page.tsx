'use client';
// ringosec.com/status: the Interlace StatusTemplate fed with Ringo's own data and theme (app/globals.css).
// Data: status.json on the repo's `status` branch, written by .github/workflows/status.yml.
// Read from GitHub, not from this site, so a new result needs no deploy.
import { useEffect, useState } from 'react';
import { StatusTemplate } from '@/components/ui/templates/status-template';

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

  if (failed) return <p role="status" className="mx-auto max-w-2xl px-5 py-16">Could not load the status data.</p>;
  if (!data) return <StatusTemplate.Skeleton />;
  return (
    <>
      <title>Status · Ringo Security</title>
      <StatusTemplate
        description={<a href="/" className="hover:text-foreground">← ringosec.com</a>}
        components={Object.entries(data.components).map(([id, c]) => ({ id, name: NAMES[id] ?? id, operational: c.ok, since: c.since }))}
        incidents={data.incidents.map((i) => ({
          id: i.component + i.started,
          componentId: i.component,
          started: i.started,
          resolved: i.resolved ?? undefined,
          detail: i.detail,
        }))}
        formatTime={when}
        footer={<>Checked every 15 minutes by <a href={RUNS} className="underline">GitHub Actions</a>. Last recorded {when(data.checked)}.</>}
      />
    </>
  );
}
