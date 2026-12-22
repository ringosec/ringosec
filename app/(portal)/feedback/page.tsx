import type { Metadata } from 'next';
import { Bug, Lightbulb, ScanSearch } from 'lucide-react';
import { Container } from '@/components/ui/container';
import { PageIntro } from '@/components/portal-header';

export const metadata: Metadata = { title: 'Feedback · Ringo Security', description: 'Suggest an idea, report a wrong finding or a bug, and vote on what others asked for.' };

const ISSUES = 'https://github.com/ringosec/scan/issues';
// No `labels` parameter: GitHub answers 404 to visitors who may not set labels.
const open = (title: string, body: string) => `${ISSUES}/new?${new URLSearchParams({ title, body })}`;

// ponytail: GitHub issues hold the posts and votes; an on-site board needs sign-in first.
const kinds = [
  { icon: Lightbulb, title: 'Suggest an idea', body: 'Something the scan should do, or do differently.', href: open('Idea: ', '**What are you trying to do?**\n\n\n**What would help?**\n') },
  { icon: ScanSearch, title: 'Report a wrong finding', body: 'The scan flagged safe code, or missed unsafe code.', href: open('Wrong finding: ', '**Rule name**\n\n\n**Smallest code that shows it** (this issue is public, so no private code)\n```ts\n\n```\n\n**Why it is wrong**\n') },
  { icon: Bug, title: 'Report a bug', body: 'The Action failed, or this site did.', href: open('Bug: ', '**What happened?**\n\n\n**What did you expect?**\n\n\n**Workflow step or log** (this issue is public, so remove secrets)\n```\n\n```\n') },
];

export default function Feedback() {
  return (
    <Container size="content" className="py-12 md:py-16" render={<main />}>
      <PageIntro title="Feedback">Tell us what to build or fix. Posts are public GitHub issues, so you need a GitHub account.</PageIntro>
      <ul className="mt-10 grid gap-4 md:grid-cols-3">
        {kinds.map(({ icon: Icon, title, body, href }) => (
          <li key={title}>
            <a href={href} data-event="feedback_clicked" className="block h-full rounded-xl border border-white/10 bg-card p-5 transition-colors hover:border-white/30">
              <Icon className="size-5 text-brand-text" aria-hidden />
              <span className="mt-4 block font-medium">{title}</span>
              <span className="mt-1 block text-sm text-muted-foreground">{body}</span>
            </a>
          </li>
        ))}
      </ul>
      <section className="mt-12 max-w-2xl">
        <h2 className="font-heading text-xl font-semibold">Vote on what others asked for</h2>
        <p className="mt-2 text-muted-foreground">Vote for an issue with a thumbs-up reaction. See the open ones <a className="text-brand-text underline" href={`${ISSUES}?${new URLSearchParams({ q: 'is:issue is:open sort:reactions-+1-desc' })}`}>by votes</a> or <a className="text-brand-text underline" href={`${ISSUES}?${new URLSearchParams({ q: 'is:issue is:open sort:created-desc' })}`}>newest first</a>.</p>
        <p className="mt-4 text-muted-foreground">Found a vulnerability in Ringo itself? <a className="text-brand-text underline" href="/help/report-a-vulnerability">Report it privately</a>.</p>
      </section>
    </Container>
  );
}
