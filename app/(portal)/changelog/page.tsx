import type { Metadata } from 'next';
import { Container } from '@/components/ui/container';
import { PageIntro } from '@/components/portal-header';

export const metadata: Metadata = { title: 'Changelog · Ringo Security', description: 'What shipped in ringosec/scan, by release.' };

const RELEASES = 'https://github.com/ringosec/scan/releases';

// Tagged releases only, newest first. Work on a branch goes on /roadmap.
const entries = [
  {
    version: 'v1', date: '2026-12-24', tag: 'New', title: 'The weekly fix PR, and Node 24',
    changes: [
      'A weekly fix workflow: one pull request with dependency upgrades that have advisories, opened only if your tests pass. You add it as a separate workflow file. It has opened real pull requests, and they were merged. So far only on our own repos.',
      'The Action runs on Node 24.',
      'CommonJS files are now checked instead of skipped.',
      'A warning names how many files could not be parsed or crashed a rule, so they are not counted as checked.',
    ],
  },
  {
    version: 'v1.0.0', date: '2026-12-16', tag: 'New', title: 'The scan, as a GitHub Action',
    changes: [
      'Security rules for JavaScript and TypeScript, including MCP tool handlers.',
      'Findings show as annotations on the file and line.',
      'A SARIF report you can send to GitHub code scanning.',
      'fail-on: finding fails the step when there are findings.',
    ],
  },
];

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export default function Changelog() {
  return (
    <Container size="content" className="py-12 md:py-16" render={<main id="main" />}>
      <PageIntro title="Changelog">What shipped, by release. Follow along <a href={`${RELEASES}.atom`} className="text-brand-text underline">by RSS</a> or <a href={RELEASES} className="text-brand-text underline">on GitHub</a>.</PageIntro>
      <ol className="mt-10 divide-y divide-white/10 border-t border-white/10">
        {entries.map((e) => (
          <li key={e.version} className="grid gap-4 py-8 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-10">
            <div className="flex items-center gap-3 text-sm text-muted-foreground md:flex-col md:items-start">
              <time dateTime={e.date}>{day(e.date)}</time>
              <span className="rounded-full border border-brand/60 px-2 py-0.5 font-mono text-xs text-brand-text">{e.tag}</span>
            </div>
            <div>
              <h2 className="font-heading text-xl font-semibold">{e.title}</h2>
              <p className="mt-1 font-mono text-sm text-muted-foreground">ringosec/scan {e.version}</p>
              <ul className="mt-4 list-disc space-y-2 pl-5">{e.changes.map((c) => <li key={c}>{c}</li>)}</ul>
            </div>
          </li>
        ))}
      </ol>
    </Container>
  );
}
