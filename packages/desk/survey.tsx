'use client';

import { useState, type FormEvent } from 'react';

const ANSWERS = [['yes', 'Yes'], ['partly', 'Partly'], ['no', 'No']] as const;

/** Throws an Error whose message is fit to show the visitor. */
async function api(init: RequestInit) {
  const res = await fetch('/api/survey', init).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok || !data) throw new Error(data?.error ?? 'Could not send that. Try again shortly.');
  return data;
}

export function Survey({ page }: { page: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState('sending');
    setError('');
    try {
      await api({ method: 'POST', body: new FormData(event.currentTarget) });
      setState('sent');
    } catch (e) {
      setError((e as Error).message);
      setState('idle');
    }
  }

  return (
    <form method="post" action="/api/survey" onSubmit={submit} className="ph-no-capture mt-10 border-t border-white/10 pt-6">
      <input type="hidden" name="page" value={page} />
      {state !== 'sent' && (
        <>
          <fieldset>
            <legend className="font-medium">Did this answer your question?</legend>
            <div className="mt-3 flex gap-2">
              {ANSWERS.map(([value, label]) => (
                <label key={value} className="flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-white/15 px-4 text-sm has-checked:border-brand-text has-checked:text-brand-text">
                  <input type="radio" name="answer" value={value} required />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="mt-4 block text-sm text-muted-foreground">
            Comment (optional)
            <textarea name="comment" maxLength={1000} rows={3} className="mt-2 w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-text" />
          </label>
          <button type="submit" disabled={state === 'sending'} data-event="survey_send_clicked" className="mt-3 inline-flex h-11 items-center rounded-lg bg-foreground px-4 text-sm font-medium text-background disabled:opacity-60">{state === 'sending' ? 'Sending…' : 'Send answer'}</button>
        </>
      )}
      <p role="status" className="text-sm empty:hidden">{state === 'sent' && 'Thanks for the answer.'}</p>
      <p role="alert" className="mt-3 text-sm empty:hidden">{error}</p>
    </form>
  );
}
