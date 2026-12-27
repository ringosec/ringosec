import { LandingTemplate } from '@/components/ui/templates/landing-template';
import { Hero } from '@/components/ui/patterns/hero';
import { FeatureGrid } from '@/components/ui/patterns/feature-grid';
import { PricingTable } from '@/components/ui/patterns/pricing-table';
import { CTASection } from '@/components/ui/patterns/cta-section';
import { Container } from '@/components/ui/container';
import { Typography } from '@/components/ui/typography';
import { MarkDark } from '@/components/mark';
import { CopyCommand } from '@/components/copy-command';
import { steps } from '@/content/roadmap';
import { ArrowRight } from 'lucide-react';

const proof = [
  { k: 'Deterministic', v: 'Same code, same verdict. Rerun it and diff it.' },
  { k: 'Rule and line', v: 'Every finding names the rule and the line, not a score.' },
  { k: 'Stays on your runner', v: 'The scan runs inside your GitHub Actions job. Your code is not uploaded to us.' },
];

const SCAN_URL = 'https://github.com/ringosec/scan';
const SCAN_STEP = '- uses: ringosec/scan@v1';
// A new workflow has nothing checked out, so the copied text needs both steps.
const USES = `- uses: actions/checkout@v5\n${SCAN_STEP}`;
const PLUGIN_URL = 'https://github.com/ringosec/scan/blob/main/plugin/README.md';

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
              eyebrow="Dependency fixes for npm projects, and a scan of your own code"
              headline={<>One dependency fix PR a week, <span className="text-brand-text">only if your tests pass</span>.</>}
              body="It groups upgrades for packages with known advisories into one pull request, after your own tests ran on it. A second check scans your JavaScript and TypeScript for injection, eval and unsafe MCP tool handlers, and marks the line in the pull request."
              actions={
                <a href="/help/weekly-fix" data-event="install_clicked" className={btnPrimary}>Set up the weekly fix <ArrowRight className="size-4" aria-hidden /></a>
              }
              media={
                // The words of a real PR: title and test run from src/fix/body.mjs in ringosec/scan.
                <CodeWindow title="Example: the weekly fix PR">
                  <p className="break-words text-foreground">fix(deps): upgrade 2 packages with known advisories</p>
                  <div className="mt-4 space-y-1 text-muted-foreground">
                    <p className="text-brand-text">Test run</p>
                    <p>npm ci &amp;&amp; npm test</p>
                    <p>Base: exit 0.</p>
                    <p>With these upgrades: exit 0.</p>
                  </div>
                  <div className="mt-4 space-y-1 border-t border-white/10 pt-3 text-muted-foreground">
                    <p className="text-brand-text">{SCAN_STEP}</p>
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
          <section aria-label="How the verdict is reached" className="border-b border-white/10">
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
            lead="The scan and the weekly fix PR work today. The rest is being built."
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
                <Badge live />
                <Typography variant="h2" as="h2" className="mt-4">Check npm packages before your agent installs them.</Typography>
                <Typography variant="long" tone="muted" className="mt-4 max-w-prose">
                  The Claude Code plugin looks up npm packages before your agent installs them. Known malware is blocked. Other findings are a warning. It is free, and we claim no detection rate. <a href={PLUGIN_URL} className="text-brand-text underline">Read what it checks and what it misses</a>.
                </Typography>
              </div>
              <CodeWindow title="install in Claude Code">
                <pre className="overflow-x-auto whitespace-pre-wrap break-words"><code>claude plugin marketplace add ringosec/scan{'\n'}claude plugin install ringosec@ringosec</code></pre>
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
          title="Free."
          lead="Nothing to buy yet."
          tiers={[
            { name: 'Free', price: '$0', description: 'The GitHub Action, as it works today.', features: ['JavaScript and TypeScript scan', 'MCP tool handler rules', 'Findings on the pull request line', 'SARIF report'], cta: <a href={SCAN_URL} data-event="install_clicked" className={`${btnGhost} xs:w-full`}>Get started</a> },
            { name: 'Weekly fix PR', price: '$0', description: 'Public and private repos.', features: ['One grouped fix PR a week', 'Your tests run before the PR opens'], cta: <a href="/help/weekly-fix" className={`${btnGhost} xs:w-full`}>Set it up</a> },
          ]}
        />
      }
      cta={
        <CTASection
          variant="card"
          tone="neutral"
          className="pt-0"
          title={<span className="flex flex-col items-center gap-6"><MarkDark size={56} />One dependency fix PR a week.</span>}
          actions={<a href="/help/weekly-fix" data-event="install_clicked" className={btnPrimary}>Set up the weekly fix <ArrowRight className="size-4" aria-hidden /></a>}
        >
          <p className="text-sm text-muted-foreground">Only want the code scan? Add two lines to your workflow.</p>
          <CopyCommand command={USES} />
        </CTASection>
      }
      footer={{
        brand: <span className="flex items-center gap-2 font-bold tracking-tight"><MarkDark size={20} /> ringosec</span>,
        tagline: 'Deterministic security checks for MCP servers and the code around them.',
        containerSize: 'content',
        groups: [
          { title: 'Product', links: [{ href: '#how', label: 'How it works' }, { href: '#agents', label: 'Agents' }, { href: '#pricing', label: 'Pricing' }] },
          { title: 'Company', links: [{ href: 'https://github.com/ringosec', label: 'GitHub', external: true }, { href: 'https://github.com/ringosec/ringosec/blob/main/SECURITY.md', label: 'Security', external: true }] },
          { title: 'Support', links: [{ href: '/help', label: 'Help' }, { href: '/feedback', label: 'Feedback' }, { href: '/roadmap', label: 'Roadmap' }, { href: '/changelog', label: 'Changelog' }, { href: '/status', label: 'Status' }] },
        ],
        copyright: `© ${new Date().getFullYear()} Ringo Security`,
      }}
    />
  );
}
