'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronUp } from 'lucide-react';

type Kind = 'idea' | 'finding' | 'bug';
type Post = { id: number; kind: Kind; title: string; body: string; status: 'open' | 'planned' | 'building' | 'shipped'; created_at: string; votes: number; mine: boolean };

const KINDS: Record<Kind, { label: string; tag: string; hint: string }> = {
  idea: { label: 'An idea', tag: 'Idea', hint: 'What are you trying to do, and what would help?' },
  finding: { label: 'A wrong finding', tag: 'Wrong finding', hint: 'Name the rule, show the smallest code that triggers it, and say why it is wrong.' },
  bug: { label: 'A bug', tag: 'Bug', hint: 'What happened, and what did you expect?' },
};
const STATUS: Record<Post['status'], string> = { open: 'Under review', planned: 'Planned', building: 'Building', shipped: 'Shipped' };
const field = 'mt-2 w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 text-base placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-text';

/** Throws an Error whose message is fit to show the visitor. */
async function api(path = '', init?: RequestInit) {
  const res = await fetch(`/api/feedback${path}`, init).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok || !data) throw new Error(data?.error ?? 'Feedback is unavailable. Try again shortly.');
  return data;
}

export function FeedbackBoard() {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState('');
  const [sort, setSort] = useState<'votes' | 'id'>('votes');
  const [busy, setBusy] = useState<number | null>(null);

  useEffect(() => {
    api().then((d) => setPosts(d.posts), (e: Error) => setError(e.message));
  }, []);

  async function vote(post: Post) {
    setBusy(post.id);
    setError('');
    try {
      const { votes, mine } = await api(`/${post.id}/vote`, { method: post.mine ? 'DELETE' : 'PUT' });
      setPosts((all) => all?.map((p) => (p.id === post.id ? { ...p, votes, mine } : p)) ?? null);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(null);
  }

  return (
    <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section aria-labelledby="requests" className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="requests" className="font-heading text-xl font-semibold">Requests</h2>
          <div className="flex gap-1 text-sm" role="group" aria-label="Sort requests">
            {([['votes', 'Most votes'], ['id', 'Newest']] as const).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={sort === key} onClick={() => setSort(key)} className="h-9 rounded-lg px-3 text-muted-foreground hover:text-foreground aria-pressed:bg-white/10 aria-pressed:text-foreground">{label}</button>
            ))}
          </div>
        </div>
        <p role="alert" className="mt-3 text-sm text-foreground empty:hidden">{error}</p>
        {!posts && !error && <p className="mt-6 text-muted-foreground">Loading requests…</p>}
        {posts?.length === 0 && <p className="mt-6 text-muted-foreground">No requests yet. Yours can be the first.</p>}
        <ul className="mt-6 grid gap-3">
          {posts && [...posts].sort((a, b) => b[sort] - a[sort] || b.id - a.id).map((p) => (
            <li key={p.id} className="flex gap-4 rounded-xl border border-white/10 bg-card p-5">
              <button type="button" disabled={busy !== null || p.status === 'shipped'} aria-pressed={p.mine} aria-label={`Vote for ${p.title}, ${p.votes} so far`} data-event="feedback_vote_clicked" onClick={() => vote(p)} className="flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-lg border border-white/15 text-sm font-medium enabled:hover:border-white/40 aria-pressed:border-brand-text aria-pressed:text-brand-text">
                <ChevronUp className="size-4" aria-hidden />
                {p.votes}
              </button>
              <div className="min-w-0">
                <h3 className="font-medium break-words">{p.title}</h3>
                <p className="mt-1 text-sm break-words whitespace-pre-wrap text-muted-foreground">{p.body}</p>
                <p className="mt-3 text-xs text-muted-foreground">{KINDS[p.kind].tag} · {STATUS[p.status]}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <PostForm />
    </div>
  );
}

/** What is planned or being built, for the roadmap. Renders nothing if there is none or the API is down. */
export function RoadmapVotes() {
  const [posts, setPosts] = useState<Post[]>([]);

  useEffect(() => {
    api().then((d) => setPosts(d.posts.filter((p: Post) => p.status === 'planned' || p.status === 'building')), () => {});
  }, []);

  if (!posts.length) return null;
  return (
    <section aria-labelledby="asked" className="mt-12">
      <h2 id="asked" className="font-heading text-lg font-semibold">Asked for by you</h2>
      <p className="mt-1 text-sm text-muted-foreground">Vote on the <a href="/feedback" className="text-brand-text underline">feedback board</a>.</p>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {posts.map((p) => (
          <li key={p.id} className="rounded-xl border border-white/10 bg-card p-4">
            <h3 className="font-medium break-words"><a href="/feedback" className="hover:underline">{p.title}</a></h3>
            <p className="mt-1 text-sm text-muted-foreground">{STATUS[p.status]} · {p.votes} {p.votes === 1 ? 'vote' : 'votes'}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PostForm() {
  const [kind, setKind] = useState<Kind>('idea');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const form = useRef<HTMLFormElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState('sending');
    setError('');
    try {
      await api('', { method: 'POST', body: new FormData(event.currentTarget) });
      form.current?.reset();
      setKind('idea');
      setState('sent');
    } catch (e) {
      setError((e as Error).message);
      setState('idle');
    }
  }

  return (
    <form ref={form} method="post" action="/api/feedback" onSubmit={submit} aria-labelledby="new-post" className="h-fit rounded-xl border border-white/10 bg-card p-5">
      <h2 id="new-post" className="font-heading text-xl font-semibold">Send feedback</h2>
      <p className="mt-1 text-sm text-muted-foreground">We read each post before it appears here. Leave out private code and secrets.</p>
      <label className="mt-5 block text-sm font-medium">
        What is it about?
        <select name="kind" value={kind} onChange={(e) => setKind(e.target.value as Kind)} className={`${field} h-11`}>
          {Object.entries(KINDS).map(([value, { label }]) => <option key={value} value={value} className="bg-background">{label}</option>)}
        </select>
      </label>
      <label className="mt-4 block text-sm font-medium">
        Title
        <input name="title" required minLength={5} maxLength={120} autoComplete="off" className={`${field} h-11`} />
      </label>
      <label className="mt-4 block text-sm font-medium">
        Details
        <textarea name="body" required minLength={10} maxLength={2000} rows={6} placeholder={KINDS[kind].hint} className={`${field} py-3`} />
      </label>
      <button type="submit" disabled={state === 'sending'} data-event="feedback_send_clicked" className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-lg bg-foreground px-4 text-sm font-medium text-background disabled:opacity-60">{state === 'sending' ? 'Sending…' : 'Send'}</button>
      <p role="status" className="mt-3 text-sm empty:hidden">{state === 'sent' && 'Thanks. Your post will appear here once we have read it.'}</p>
      <p role="alert" className="mt-3 text-sm empty:hidden">{error}</p>
    </form>
  );
}
