import type { Metadata } from 'next';
import { Console } from '@ringosec/desk/console';
import { Container } from '@/components/ui/container';
import { PageIntro } from '@/components/portal-header';

export const metadata: Metadata = { title: 'Admin · Ringo Security', robots: { index: false, follow: false } };

export default function Admin() {
  return (
    <Container size="content" className="py-12 md:py-16" render={<main id="main" />}>
      <PageIntro title="Desk">Feedback, support, surveys and incidents. Private.</PageIntro>
      <Console />
    </Container>
  );
}
