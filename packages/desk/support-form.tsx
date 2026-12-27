'use client';

import { useState, type FormEvent } from 'react';

const field = 'mt-2 w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 text-base placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-text';

/** Throws an Error whose message is fit to show the visitor. */
async function api(init: RequestInit) {
  const res = await fetch('/api/support', init).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok || !data) throw new Error(data?.error ?? 'Support is unavailable. Try again shortly.');
  return data;
}

export function SupportForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setState('sending');
    setError('');
    try {
      await api({ method: 'POST', body: new FormData(form) });
      form.reset();
      setState('sent');
    } catch (e) {
      setError((e as Error).message);
      setState('idle');
    }
  }

  return (
    <form method="post" action="/api/support" onSubmit={submit} aria-label="Contact support" className="ph-no-capture mt-10 max-w-xl rounded-xl border border-white/10 bg-card p-5">
      <label className="block text-sm font-medium">
        Your email
        <input name="email" type="email" required maxLength={254} autoComplete="email" className={`${field} h-11`} />
      </label>
      <label className="mt-4 block text-sm font-medium">
        Message
        <textarea name="body" required minLength={10} maxLength={5000} rows={8} placeholder="What happened, and what did you expect? Leave out private code and secrets." className={`${field} py-3`} />
      </label>
      <button type="submit" disabled={state === 'sending'} data-event="support_send_clicked" className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-lg bg-foreground px-4 text-sm font-medium text-background disabled:opacity-60">{state === 'sending' ? 'Sending…' : 'Send'}</button>
      <p role="status" className="mt-3 text-sm empty:hidden">{state === 'sent' && 'Thanks. Your message is in our inbox.'}</p>
      <p role="alert" className="mt-3 text-sm empty:hidden">{error}</p>
    </form>
  );
}
