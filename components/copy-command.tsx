'use client';
import * as React from 'react';
import { Check, Copy } from 'lucide-react';
import { copyText } from '@/lib/clipboard';

export function CopyCommand({ command }: { command: string }) {
  const [state, setState] = React.useState<'idle' | 'copied' | 'failed'>('idle');
  const copied = state === 'copied';
  const copy = async () => {
    if (!(await copyText(command))) return setState('failed');
    setState('copied');
    setTimeout(() => setState('idle'), 1500);
  };
  return (
    <div className="inline-flex max-w-full flex-col items-center gap-2">
      <button
        type="button"
        data-event="command_copied"
        onClick={copy}
        className="group inline-flex min-h-11 items-center gap-3 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 font-mono text-sm text-foreground transition-colors hover:border-white/30 hover:bg-white/[0.07] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-text"
        aria-label={`Copy ${command}`}
      >
        <span className="whitespace-pre text-left">{command}</span>
        {copied ? <Check className="size-4 text-brand-text" aria-hidden /> : <Copy className="size-4 text-coat transition-colors group-hover:text-foreground" aria-hidden />}
      </button>
      <span aria-live="polite" className={state === 'failed' ? 'text-left text-sm text-muted-foreground' : 'sr-only'}>
        {copied && 'Copied'}
        {state === 'failed' && <>Could not copy. Select the text instead: <code className="mt-1 block select-all whitespace-pre-wrap break-words text-foreground">{command}</code></>}
      </span>
    </div>
  );
}
