import { LandingTemplate } from '@/components/ui/templates/landing-template';
import { Hero } from '@/components/ui/patterns/hero';
import { FeatureGrid } from '@/components/ui/patterns/feature-grid';
import { PricingTable } from '@/components/ui/patterns/pricing-table';
import { CTASection } from '@/components/ui/patterns/cta-section';
import { Container } from '@/components/ui/container';
import { Typography } from '@/components/ui/typography';
import { MarkDark } from '@/components/mark';
import { CopyCommand } from '@/components/copy-command';
import { ArrowRight, GitPullRequest, Radar, ScanSearch, ShieldCheck } from 'lucide-react';

// ponytail: content inline; move to content/ when a second page needs it.
// Only what ringosec/scan does today is "Works today". scripts/check-claims.mjs holds the page to it.
const steps = [
  { icon: <ScanSearch className="size-5" />, title: 'Scan the code', live: true, body: 'Injection, eval and unsafe MCP tool handlers in your JavaScript and TypeScript, marked on the line in the pull request.' },
  { icon: <Radar className="size-5" />, title: 'Keep what is reached', live: false, body: 'Dependency advisories, cut down to the ones your code actually calls.' },
  { icon: <GitPullRequest className="size-5" />, title: 'One fix PR a week', live: false, body: 'Reached risks grouped into one pull request instead of forty.' },
  { icon: <ShieldCheck className="size-5" />, title: 'Prove it', live: false, body: 'Each fix with the call path it closes and the test that shows it holds.' },
];

const proof = [
  { k: 'Deterministic', v: 'Same code, same verdict. Rerun it and diff it.' },
  { k: 'Rule and line', v: 'Every finding names the rule and the line, not a score.' },
  { k: 'Stays on your runner', v: 'The scan runs inside your GitHub Actions job. Your code is not uploaded to us.' },
];

const SCAN_URL = 'https://github.com/ringosec/scan';
const USES = '- uses: ringosec/scan@v1';

const btn = 'inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg px-5 text-sm font-medium transition-colors xs:w-auto';
const btnPrimary = `${btn} bg-foreground text-background hover:bg-foreground/90`;
const btnGhost = `${btn} border border-white/15 hover:bg-white/[0.06]`;

function Badge({ live }: { live: boolean }) {
  return <span className={`inline-block rounded-full border px-2 py-0.5 font-mono text-xs ${live ? 'border-brand/60 text-brand-text' : 'border-white/15 text-muted-foreground'}`}>{live ? 'Works today' : 'Coming'}</span>;
}

function CodeWindow({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#0b0b0b] shadow-[0_30px_100px_-30px_rgb(168_85_42/0.45)]">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
        <span className="size-2.5 rounded-full bg-white/15" /><span className="size-2.5 rounded-full bg-white/15" /><span className="size-2.5 rounded-full bg-white/15" />
        <span className="ml-2 truncate font-mono text-xs text-coat">{title}</span>
      </div>
      <div className="p-4 font-mono text-[13px] leading-relaxed sm:p-5">{children}</div>
    </div>
  );
}

export default function Page() {
  return (
    <LandingTemplate
      className="min-h-dvh overflow-x-clip"
      topbar={{
        logo: <a href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight"><MarkDark size={24} /> ringosec</a>,
        links: [
          { href: '#how', label: 'How it works' },
          { href: '#agents', label: 'Agents' },
          { href: '#pricing', label: 'Pricing' },
          { href: 'https://github.com/ringosec', label: 'GitHub', external: true },
        ],
        containerSize: 'content',
        actions: <a href={SCAN_URL} data-event="install_clicked" className="inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-sm font-medium text-background">Get started</a>,
      }}
      hero={
        <div className="relative isolate border-b border-white/10">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.04)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_80%_70%_at_70%_0%,black,transparent)]" />
          <Container size="content">
            <Hero
              eyebrow="Security checks for MCP servers and the code around them"
              headline={<>Catch unsafe code <span className="text-brand-text">before it merges</span>.</>}
              body="ringosec/scan is a GitHub Action that finds injection, eval and unsafe MCP tool handlers in JavaScript and TypeScript, and marks the line in your pull request."
              actions={
                <>
                  <CopyCommand command={USES} />
                  <a href={SCAN_URL} data-event="install_clicked" className={btnPrimary}>Get started <ArrowRight className="size-4" aria-hidden /></a>
                </>
              }
              media={
                <CodeWindow title=".github/workflows/security.yml">
                  <pre className="overflow-x-auto"><code>on: pull_request{'\n'}jobs:{'\n'}  scan:{'\n'}    runs-on: ubuntu-latest{'\n'}    steps:{'\n'}      - uses: actions/checkout@v4{'\n'}      <span className="text-brand-text">{USES}</span></code></pre>
                  <div className="mt-4 space-y-1 border-t border-white/10 pt-3 text-muted-foreground">
                    <p>example/finding.js:1</p>
                    <p className="break-words text-foreground">node-security/detect-eval-with-expression</p>
                    <p>CWE-95: eval() on an input</p>
                  </div>
                </CodeWindow>
              }
            />
          </Container>
        </div>
      }
      features={
        <>
          <section aria-label="Why teams trust the verdict" className="border-b border-white/10">
            <Container size="content">
              <dl className="grid divide-y divide-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {proof.map((p) => (
                  <div key={p.k} className="py-6 sm:px-6 sm:first:pl-0 sm:last:pr-0">
                    <dt className="text-sm font-semibold">{p.k}</dt>
                    <dd className="mt-1 text-sm text-muted-foreground">{p.v}</dd>
                  </div>
                ))}
              </dl>
            </Container>
          </section>

          <FeatureGrid
            id="how"
            className="scroll-mt-20 py-section-comfortable"
            cols={4}
            title="What it does, and what comes next"
            lead="The scan works today. The rest is being built."
            features={steps.map((s) => ({
              icon: s.icon,
              title: s.title,
              description: s.body,
              action: <Badge live={s.live} />,
            }))}
          />

          <section id="agents" className="scroll-mt-20 border-y border-white/10 bg-card/40 py-section-comfortable">
            <Container size="content" className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <div className="min-w-0">
                <Badge live={false} />
                <Typography variant="h2" as="h2" className="mt-4">Your agent asks before it installs.</Typography>
                <Typography variant="long" tone="muted" className="mt-4 max-w-prose">
                  Before your agent adds a package, a server or a skill, it will get a verdict with the rule and the line that triggered it. We are building this now.
                </Typography>
              </div>
              <CodeWindow title="preview · not released">
                <pre className="overflow-x-auto whitespace-pre-wrap break-words"><code><span className="text-coat">agent ›</span> install a new MCP server{'\n'}<span className="text-coat">ringosec ›</span> <span className="text-brand-text">hold</span>: a tool argument reaches a shell call</code></pre>
              </CodeWindow>
            </Container>
          </section>
        </>
      }
      pricing={
        <PricingTable
          cols={2}
          id="pricing"
          className="scroll-mt-20 py-section-comfortable"
          title="Free today. Team is coming."
          lead="Nothing to buy yet."
          tiers={[
            { name: 'Free', price: '$0', description: 'The GitHub Action, as it works today.', features: ['JavaScript and TypeScript scan', 'MCP tool handler rules', 'Findings on the pull request line', 'SARIF report'], cta: <a href={SCAN_URL} data-event="install_clicked" className={`${btnGhost} xs:w-full`}>Get started</a> },
            { name: 'Team', price: '$15', description: 'Planned price per private repo, per month, plus tax. Not on sale yet.', features: ['One grouped fix PR a week', 'Proof with every fix', 'Monthly report'], cta: <Badge live={false} /> },
          ]}
        />
      }
      cta={
        <CTASection
          variant="card"
          tone="neutral"
          className="pt-0"
          title={<span className="flex flex-col items-center gap-6"><MarkDark size={56} />Add one line to your workflow.</span>}
          actions={<><CopyCommand command={USES} /><a href={SCAN_URL} data-event="install_clicked" className={btnPrimary}>Get started <ArrowRight className="size-4" aria-hidden /></a></>}
        />
      }
      footer={{
        brand: <span className="flex items-center gap-2 font-bold tracking-tight"><MarkDark size={20} /> ringosec</span>,
        tagline: 'Deterministic security checks for MCP servers and the code around them.',
        containerSize: 'content',
        groups: [
          { title: 'Product', links: [{ href: '#how', label: 'How it works' }, { href: '#agents', label: 'Agents' }, { href: '#pricing', label: 'Pricing' }] },
          { title: 'Company', links: [{ href: 'https://github.com/ringosec', label: 'GitHub', external: true }, { href: 'https://github.com/ringosec/ringosec/blob/main/SECURITY.md', label: 'Security', external: true }] },
          { title: 'Support', links: [{ href: '/help', label: 'Help' }, { href: 'https://github.com/ringosec/scan/issues', label: 'Feedback', external: true }, { href: 'https://github.com/ringosec/scan/releases', label: 'Changelog', external: true }, { href: '/status', label: 'Status' }] },
        ],
        copyright: `© ${new Date().getFullYear()} Ringo Security`,
      }}
    />
  );
}
