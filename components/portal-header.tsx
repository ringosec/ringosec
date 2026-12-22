'use client';
import { usePathname } from 'next/navigation';
import { Container } from '@/components/ui/container';
import { MarkDark } from '@/components/mark';

const TABS = [['/help', 'Help'], ['/roadmap', 'Roadmap'], ['/changelog', 'Changelog'], ['/feedback', 'Feedback'], ['/support', 'Support'], ['/status', 'Status']];

/** One header for every support page, so they read as one place. */
export function PortalHeader() {
  const path = usePathname();
  return (
    <header className="border-b border-white/10">
      <Container size="content" className="flex flex-col gap-x-10 sm:flex-row sm:items-stretch">
        <a href="/" className="flex items-center gap-2 pt-4 text-lg font-bold tracking-tight sm:py-4"><MarkDark size={24} /> ringosec</a>
        <nav aria-label="Support" className="flex gap-4 overflow-x-auto sm:gap-6">
          {TABS.map(([href, label]) => {
            const active = path === href || path.startsWith(`${href}/`);
            return (
              <a key={href} href={href} aria-current={active ? 'page' : undefined}
                className={`flex min-h-11 shrink-0 items-center border-b-2 text-sm transition-colors hover:text-foreground ${active ? 'border-brand-text font-medium text-foreground' : 'border-transparent text-muted-foreground'}`}>
                {label}
              </a>
            );
          })}
        </nav>
      </Container>
    </header>
  );
}

export function PageIntro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="max-w-2xl">
      <h1 className="font-heading text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
      <p className="mt-3 text-muted-foreground">{children}</p>
    </div>
  );
}
