'use client';
// ringosec.com/status: the Interlace StatusTemplate fed with Ringo's own data and theme (app/globals.css).
// Data: /api/status, which the Worker's Cron Trigger (worker.mjs `probe`) keeps in D1 every 15 minutes.
import { useEffect, useState } from 'react';
import { PageIntro } from '@/components/portal-header';
import { Container } from '@/components/ui/container';
import { StatusTemplate } from '@/components/ui/templates/status-template';

const SOURCE = '/api/status';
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

  if (failed) return (
    <Container size="content" className="py-12 md:py-16" render={<main />}>
      <PageIntro title="Status"><span role="status">Could not load the status data. Try again in a minute.</span></PageIntro>
    </Container>
  );
  if (!data) return <StatusTemplate.Skeleton />;
  return (
    <StatusTemplate
      description="Whether the site, the APIs and the Action are working, and past incidents."
      components={Object.entries(data.components).map(([id, c]) => ({ id, name: NAMES[id] ?? id, operational: c.ok, since: c.since }))}
      incidents={data.incidents.map((i) => ({
        id: i.component + i.started,
        componentId: i.component,
        started: i.started,
        resolved: i.resolved ?? undefined,
        detail: i.detail,
      }))}
      formatTime={when}
      footer={<>Checked every 15 minutes. Last checked {when(data.checked)}.</>}
    />
  );
}
