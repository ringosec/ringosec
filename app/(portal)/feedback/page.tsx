import type { Metadata } from 'next';
import { FeedbackBoard } from '@ringosec/feedback/board';
import { Container } from '@/components/ui/container';
import { PageIntro } from '@/components/portal-header';

export const metadata: Metadata = { title: 'Feedback · Ringo Security', description: 'Suggest an idea, report a wrong finding or a bug, and vote on what others asked for.' };

export default function Feedback() {
  return (
    <Container size="content" className="py-12 md:py-16" render={<main id="main" />}>
      <PageIntro title="Feedback">Tell us what to build or fix, and vote on what others asked for. No account needed.</PageIntro>
      <FeedbackBoard />
      <p className="mt-12 text-sm text-muted-foreground">Voting sets one cookie, so each browser counts once.</p>
      <p className="mt-2 text-muted-foreground">Found a vulnerability in Ringo itself? <a className="text-brand-text underline" href="/help/report-a-vulnerability">Report it privately</a>.</p>
    </Container>
  );
}
