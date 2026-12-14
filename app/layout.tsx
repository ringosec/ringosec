import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Ringo Security: keep the code you didn’t write safe and current',
  description:
    'Ringo finds the dependency, MCP server and skill risks your code actually reaches, and sends one grouped fix PR a week.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" data-scheme="dark">
      <body className="bg-background text-foreground antialiased">{children}</body>
    </html>
  );
}
