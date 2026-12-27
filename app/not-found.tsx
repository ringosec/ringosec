import type { Metadata } from 'next';
import { Container } from '@/components/ui/container';
import { PageIntro, PortalHeader } from '@/components/portal-header';

export const metadata: Metadata = { title: 'Page not found · Ringo Security', description: 'There is no page at this address.' };

const link = 'text-brand-text underline';

export default function NotFound() {
  return (
    <>
      <PortalHeader />
      <Container size="content" className="py-12 md:py-16" render={<main id="main" />}>
        <PageIntro title="Page not found">
          There is no page at this address. Go to the <a href="/" className={link}>home page</a>, <a href="/help/install" className={link}>set up Ringo</a> or read the <a href="/help" className={link}>help articles</a>.
        </PageIntro>
      </Container>
    </>
  );
}
