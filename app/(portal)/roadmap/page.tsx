import type { Metadata } from 'next';
import { RoadmapVotes } from '@ringosec/feedback/board';
import { Container } from '@/components/ui/container';
import { PageIntro } from '@/components/portal-header';
import { steps } from '@/content/roadmap';

export const metadata: Metadata = { title: 'Roadmap · Ringo Security', description: 'What works today, what we are building, and what comes next.' };

const columns = [
  { name: 'Building now', description: 'In progress.', items: [{ title: 'A verdict before your agent installs', body: 'Your coding agent asks before it adds a package, a server or a skill, and gets an answer.' }] },
  { name: 'Coming', description: 'Planned, no dates yet.', items: steps.filter((s) => !s.live) },
  { name: 'Works today', description: 'In ringosec/scan@v1.', items: steps.filter((s) => s.live) },
];

export default function Roadmap() {
  return (
    <Container size="content" className="py-12 md:py-16" render={<main />}>
      <PageIntro title="Roadmap">What we are building, in order. Want something sooner, or something else? <a href="/feedback" className="text-brand-text underline">Tell us</a>.</PageIntro>
      <div className="mt-10 grid items-start gap-6 md:grid-cols-3">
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
