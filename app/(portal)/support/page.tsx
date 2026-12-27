import type { Metadata } from 'next';
import { SupportForm } from '@ringosec/desk/support-form';
import { Container } from '@/components/ui/container';
import { PageIntro } from '@/components/portal-header';

export const metadata: Metadata = { title: 'Support · Ringo Security', description: 'Ask us a question or tell us what went wrong.' };

export default function Support() {
  return (
    <Container size="content" className="py-12 md:py-16" render={<main id="main" />}>
      <PageIntro title="Support">Ask a question or tell us what went wrong. We reply by email. The <a href="/help" className="text-brand-text underline">help articles</a> may answer it now.</PageIntro>
      <SupportForm />
      <p className="mt-12 text-muted-foreground">Found a vulnerability in Ringo itself? <a className="text-brand-text underline" href="/help/report-a-vulnerability">Report it privately</a>.</p>
    </Container>
  );
}
