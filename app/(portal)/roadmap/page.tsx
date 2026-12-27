import type { Metadata } from 'next';
import { RoadmapVotes } from '@ringosec/feedback/board';
import { Container } from '@/components/ui/container';
import { PageIntro } from '@/components/portal-header';
import { steps } from '@/content/roadmap';

export const metadata: Metadata = { title: 'Roadmap · Ringo Security', description: 'What works today, what we are building, and what comes next.' };

// Released, but not part of the home page's list of what the scan does.
const plugin = { title: 'Check npm packages before your agent installs them', body: 'In the Claude Code plugin, not in scan@v1. Known malware is blocked. Other findings are a warning.' };

const columns = [
  { name: 'Coming', description: 'Planned, no dates yet.', items: steps.filter((s) => !s.live) },
  { name: 'Works today', description: 'Released in ringosec/scan.', items: [...steps.filter((s) => s.live), plugin] },
];

export default function Roadmap() {
  return (
    <Container size="content" className="py-12 md:py-16" render={<main id="main" />}>
      <PageIntro title="Roadmap">What we are building, in order. Want something sooner, or something else? <a href="/feedback" className="text-brand-text underline">Tell us</a>.</PageIntro>
      <div className="mt-10 grid items-start gap-6 md:grid-cols-2">
        {columns.map((c) => (
          <section key={c.name}>
            <h2 className="flex items-center gap-2 font-heading text-lg font-semibold">{c.name} <span className="rounded-full border border-white/15 px-2 font-mono text-xs leading-5 font-normal text-muted-foreground"><span className="sr-only">Items: </span>{c.items.length}</span></h2>
            <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
            <ul className="mt-4 space-y-3">
              {c.items.map((i) => (
                <li key={i.title} className="rounded-xl border border-white/10 bg-card p-4">
                  <h3 className="font-medium">{i.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{i.body}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <RoadmapVotes />
    </Container>
  );
}
