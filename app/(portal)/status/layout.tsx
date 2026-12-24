import type { Metadata } from 'next';

// The page is a client component, so its metadata lives here.
export const metadata: Metadata = { title: 'Status · Ringo Security', description: 'Whether the site, the APIs and the Action are working, and past incidents.' };

export default function StatusLayout({ children }: { children: React.ReactNode }) {
  return children;
}
