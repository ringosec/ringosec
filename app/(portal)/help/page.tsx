import type { Metadata } from 'next';
import { Container } from '@/components/ui/container';
import { HelpSearch } from '@/components/help-search';
import { PageIntro } from '@/components/portal-header';
import { articles, categories } from '@/content/help';

export const metadata: Metadata = { title: 'Help · Ringo Security', description: 'Install ringosec/scan, what it sends, pricing, and how to report a vulnerability.' };

export default function Help() {
  return (
    <Container size="content" className="py-12 md:py-16" render={<main id="main" />}>
      <PageIntro title="What do you need help with?">Short answers about the scan, your data and pricing.</PageIntro>
      <HelpSearch categories={categories} articles={articles.map(({ body: _, ...entry }) => entry)} />
    </Container>
  );
}
