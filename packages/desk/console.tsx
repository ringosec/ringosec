'use client';

import { useCallback, useEffect, useState } from 'react';

type Post = { id: number; kind: string; title: string; body: string; status: string; created_at: string; votes: number };
type Message = { id: number; email: string; body: string; status: 'open' | 'closed'; created_at: string };
type Overview = {
  posts: Post[];
  messages: Message[];
  survey: { page: string; yes: number; partly: number; no: number }[];
  comments: { id: number; page: string; answer: string; comment: string; created_at: string }[];
  incidents: { id: number; component: string; started: string; resolved: string | null; detail: string | null }[];
};
type Tab = 'Feedback' | 'Support' | 'Surveys' | 'Incidents';

const STATUSES = [['pending', 'Waiting for review (hidden)'], ['open', 'Approved: under review'], ['planned', 'Planned'], ['building', 'Building'], ['shipped', 'Shipped'], ['declined', 'Declined (hidden)']];
const card = 'rounded-xl border border-white/10 bg-card p-5';
const button = 'inline-flex h-11 items-center rounded-lg border border-white/15 px-4 text-sm font-medium hover:border-white/40 disabled:opacity-60';
const meta = 'mt-3 text-xs text-muted-foreground';
const when = (iso: string) => new Date(iso).toLocaleString();

/** Throws an Error whose message is fit to show. An expired Access session lands here too. */
async function api(path: string, init?: RequestInit) {
  const res = await fetch(`/admin/api/${path}`, init).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok || !data) throw new Error(data?.error ?? 'Not available. Reload the page to sign in again.');
  return data;
}

export function Console() {
  const [data, setData] = useState<Overview | null>(null);
  const [tab, setTab] = useState<Tab>('Feedback');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api('overview').then(setData, (e: Error) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  async function change(path: string, method: 'POST' | 'DELETE', status?: string) {
    setBusy(true);
    setError('');
    try {
      await api(path, { method, body: status && JSON.stringify({ status }) });
    } catch (e) {
      setError((e as Error).message);
    }
    await load();
    setBusy(false);
  }

  // What needs attention, per tab. Surveys: answers that said the page did not help.
  const waiting: Record<Tab, number> = {
    Feedback: data?.posts.filter((p) => p.status === 'pending').length ?? 0,
    Support: data?.messages.filter((m) => m.status === 'open').length ?? 0,
    Surveys: data?.survey.reduce((n, s) => n + s.no, 0) ?? 0,
    Incidents: data?.incidents.filter((i) => !i.resolved).length ?? 0,
  };

  return (
    <div className="ph-no-capture">
      <div className="mt-8 flex flex-wrap gap-1 text-sm" role="group" aria-label="Sections">
        {(Object.keys(waiting) as Tab[]).map((name) => (
          <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)} className="h-11 rounded-lg px-4 text-muted-foreground hover:text-foreground aria-pressed:bg-white/10 aria-pressed:text-foreground">
            {name}{waiting[name] > 0 && ` (${waiting[name]})`}
          </button>
        ))}
      </div>
      <p role="alert" className="mt-3 text-sm empty:hidden">{error}</p>
      {!data && !error && <p className="mt-6 text-muted-foreground">Loading…</p>}

      {data && tab === 'Feedback' && (
        <List empty="No posts." items={data.posts.map((p) => (
          <li key={p.id} className={card}>
            <h2 className="font-medium break-words">{p.title}</h2>
            <p className="mt-1 text-sm break-words whitespace-pre-wrap text-muted-foreground">{p.body}</p>
            <p className={meta}>{p.kind} · {p.votes} votes · {when(p.created_at)}</p>
            <label className="mt-3 block text-sm">
              Status
              <select value={p.status} disabled={busy} onChange={(e) => change(`posts/${p.id}`, 'POST', e.target.value)} className="ml-3 h-11 rounded-lg border border-white/15 bg-background px-3">
                {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </li>
        ))} />
      )}

      {data && tab === 'Support' && (
        <List empty="No messages." items={data.messages.map((m) => (
          <li key={m.id} className={card}>
            <h2 className="font-medium break-all">{m.email}</h2>
            <p className="mt-1 text-sm break-words whitespace-pre-wrap text-muted-foreground">{m.body}</p>
            <p className={meta}>{m.status} · {when(m.created_at)}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {/* Encoded so a %-sequence in an address cannot add recipients. */}
              <a className={button} href={`mailto:${encodeURIComponent(m.email).replace('%40', '@')}?subject=${encodeURIComponent('Your message to Ringo Security')}`}>Reply</a>
              <button type="button" className={button} disabled={busy} onClick={() => change(`messages/${m.id}`, 'POST', m.status === 'open' ? 'closed' : 'open')}>{m.status === 'open' ? 'Close' : 'Reopen'}</button>
              <button type="button" className={button} disabled={busy} onClick={() => confirm(`Delete the message from ${m.email}? This cannot be undone.`) && change(`messages/${m.id}`, 'DELETE')}>Delete</button>
            </div>
          </li>
        ))} />
      )}

      {data && tab === 'Surveys' && (
        <>
          <List empty="No answers yet." items={data.survey.map((s) => (
            <li key={s.page} className={card}>
              <a href={s.page} className="font-medium break-all underline">{s.page}</a>
              <p className={meta}>{s.yes} yes · {s.partly} partly · {s.no} no</p>
            </li>
          ))} />
          <h2 className="mt-10 font-heading text-xl font-semibold">Latest comments</h2>
          <List empty="No comments." items={data.comments.map((c) => (
            <li key={c.id} className={card}>
              <p className="text-sm break-words whitespace-pre-wrap">{c.comment}</p>
              <p className={meta}>{c.page} · {c.answer} · {when(c.created_at)}</p>
            </li>
          ))} />
        </>
      )}

      {data && tab === 'Incidents' && (
        <List empty="No incidents." items={data.incidents.map((i) => (
          <li key={i.id} className={card}>
            <h2 className="font-medium">{i.component}: {i.resolved ? 'resolved' : 'ongoing'}</h2>
            <p className="mt-1 text-sm break-words text-muted-foreground">{i.detail}</p>
            <p className={meta}>{when(i.started)}{i.resolved && ` to ${when(i.resolved)}`}</p>
          </li>
        ))} />
      )}
    </div>
  );
}

function List({ items, empty }: { items: React.ReactNode[]; empty: string }) {
  return items.length ? <ul className="mt-6 grid gap-3">{items}</ul> : <p className="mt-6 text-muted-foreground">{empty}</p>;
}
