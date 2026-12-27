'use client';
import * as React from 'react';
import { Check, Copy } from 'lucide-react';
import { copyText } from '@/lib/clipboard';

export function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <button
      type="button"
      data-event="command_copied"
      onClick={async () => { if (await copyText(command)) { setCopied(true); setTimeout(() => setCopied(false), 1500); } }}
      className="group inline-flex min-h-11 items-center gap-3 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 font-mono text-sm text-foreground transition-colors hover:border-white/30 hover:bg-white/[0.07] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-text"
      aria-label={`Copy ${command}`}
    >
      <span className="whitespace-pre text-left">{command}</span>
      {copied ? <Check className="size-4 text-brand-text" aria-hidden /> : <Copy className="size-4 text-coat transition-colors group-hover:text-foreground" aria-hidden />}
      <span className="sr-only" aria-live="polite">{copied ? 'Copied' : ''}</span>
    </button>
  );
}
