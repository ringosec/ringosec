'use client';
import * as React from 'react';
import { Check, Copy } from 'lucide-react';
import posthog from 'posthog-js';

export function CopyCommand({ command, location }: { command: string; location?: string }) {
  const [copied, setCopied] = React.useState(false);
  const copy = () =>
    navigator.clipboard.writeText(command).then(
      () => {
        posthog.capture('command_copied', { command, location });
        posthog.logger?.info('install command copied', { command, location });
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      },
      (error: unknown) => {
        posthog.logger?.warn('install command copy failed', { location, error_name: error instanceof Error ? error.name : 'unknown' });
      },
    );
  return (
    <button
      type="button"
      onClick={copy}
      className="group inline-flex h-11 items-center gap-3 rounded-lg border border-white/15 bg-white/[0.04] px-4 font-mono text-sm text-foreground transition-colors hover:border-white/30 hover:bg-white/[0.07] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-text"
      aria-label={`Copy ${command}`}
    >
      <span className="text-coat">$</span>
      <span>{command}</span>
      {copied ? <Check className="size-4 text-brand-text" aria-hidden /> : <Copy className="size-4 text-coat transition-colors group-hover:text-foreground" aria-hidden />}
      <span className="sr-only" aria-live="polite">{copied ? 'Copied' : ''}</span>
    </button>
  );
}
