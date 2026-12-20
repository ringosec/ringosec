import { LandingTemplate } from '@/components/ui/templates/landing-template';
import { Hero } from '@/components/ui/patterns/hero';
import { FeatureGrid } from '@/components/ui/patterns/feature-grid';
import { PricingTable } from '@/components/ui/patterns/pricing-table';
import { CTASection } from '@/components/ui/patterns/cta-section';
import { Container } from '@/components/ui/container';
import { Typography } from '@/components/ui/typography';
import { MarkDark } from '@/components/mark';
import { CopyCommand } from '@/components/copy-command';
import { ArrowRight, Check, GitPullRequest, Radar, ScanSearch, ShieldCheck } from 'lucide-react';

// ponytail: content inline; move to content/ when a second page needs it.
const steps = [
  { icon: <ScanSearch className="size-5" />, title: 'Find', plan: 'Free', body: 'Every dependency, MCP server and agent skill in the repo, matched against known advisories.' },
  { icon: <Radar className="size-5" />, title: 'Keep what is reached', plan: 'Free', body: 'Only what your code actually calls stays. Every dropped alert shows the reason.' },
  { icon: <GitPullRequest className="size-5" />, title: 'One fix PR a week', plan: 'Team', body: 'Reached risks and drift, grouped into one reviewed pull request instead of forty.' },
  { icon: <ShieldCheck className="size-5" />, title: 'Prove it', plan: 'Team', body: 'Each fix ships with the call path it closes and the test that shows it holds.' },
];

const proof = [
  { k: 'Deterministic', v: 'Same input, same verdict. Rerun it and diff it.' },
  { k: 'Rule and line', v: 'Every finding names the rule and the line, not a score.' },
  { k: 'Drift history', v: 'Registry-wide history of when a tool changed.' },
];

// An illustrative run: counts only, no package names (we never name an open finding in public).
const scan = [
  { t: 'Dependencies, MCP servers, skills', v: '1,307' },
  { t: 'Known advisories', v: '214' },
  { t: 'Reached from your code', v: '9', hi: true },
  { t: 'Fix pull requests', v: '1', hi: true },
];

const btn = 'inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg px-5 text-sm font-medium transition-colors xs:w-auto';
const btnPrimary = `${btn} bg-foreground text-background hover:bg-foreground/90`;
const btnGhost = `${btn} border border-white/15 hover:bg-white/[0.06]`;
const field = 'h-11 w-full rounded-lg border border-white/15 bg-transparent px-3 text-sm';

// Stripe Customer Portal login page (sandbox): the customer gets a one-time link by email to manage or cancel.
const MANAGE_BILLING_URL = 'https://billing.stripe.com/p/login/00wdR898U9ka2f8bU7dIA00';

// Turnstile site key, public. Unset (local, sandbox): no widget, and worker.mjs skips the check.
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

// Plain HTML form: worker.mjs turns it into a Stripe Checkout session. Turnstile is the only client JS.
function SubscribeForm() {
  return (
    <form action="/api/checkout" method="post" className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">GitHub organization
        <input name="org" required pattern="[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}" autoComplete="organization" placeholder="your-org" className={field} />
      </label>
      <label className="flex flex-col gap-1 text-sm">Private repos
        <input name="repos" type="number" required min={1} max={1000} defaultValue={1} className={field} />
      </label>
      {TURNSTILE_SITE_KEY && (
        <>
          <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
          <div className="cf-turnstile" data-sitekey={TURNSTILE_SITE_KEY} data-theme="dark" />
        </>
      )}
      <button type="submit" className={`${btnPrimary} xs:w-full`}>Subscribe</button>
      <a href={MANAGE_BILLING_URL} className={`${btnGhost} xs:w-full`}>Manage billing</a>
    </form>
  );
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

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-xs uppercase tracking-[0.2em] text-brand-text">{children}</p>;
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
        actions: <a href="https://github.com/ringosec" data-event="install_clicked" className="inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-sm font-medium text-background">Get started</a>,
      }}
      hero={
        <div className="relative isolate border-b border-white/10">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.04)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_80%_70%_at_70%_0%,black,transparent)]" />
          <Container size="content">
            <Hero
              eyebrow="Security for MCP servers, agent skills and dependencies"
              headline={<>Keep the code you <span className="text-brand-text">didn’t write</span> safe and current.</>}
              body="ringosec reads your dependencies, MCP servers and agent skills, keeps only what your code reaches, and sends one fix PR a week."
              actions={
                <>
                  <CopyCommand command="npx ringosec scan" />
                  <a href="https://github.com/ringosec" data-event="install_clicked" className={btnPrimary}>Get started <ArrowRight className="size-4" aria-hidden /></a>
                </>
              }
              media={
                <CodeWindow title="~/your-repo · example run">
                  <p><span className="text-coat">$</span> npx ringosec scan</p>
                  <dl className="mt-3 space-y-2">
                    {scan.map((r) => (
                      <div key={r.t} className="flex items-baseline gap-3">
                        <Check className="size-3.5 shrink-0 translate-y-0.5 text-brand-text" aria-hidden />
                        <dt className="min-w-0 flex-1 text-muted-foreground">{r.t}</dt>
                        <dd className={r.hi ? 'font-semibold text-foreground' : 'text-muted-foreground'}>{r.v}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-4 border-t border-white/10 pt-3 text-muted-foreground"><span className="text-brand-text">→</span> 205 alerts dropped: the vulnerable code is never called.</p>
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
            title="From two hundred alerts to one pull request"
            lead="Finding and filtering is free. The weekly fix PR is the Team plan."
            features={steps.map((s) => ({
              icon: s.icon,
              title: s.title,
              description: s.body,
              action: <span className={`inline-block rounded-full border px-2 py-0.5 font-mono text-xs ${s.plan === 'Free' ? 'border-white/15 text-muted-foreground' : 'border-brand/60 text-brand-text'}`}>{s.plan}</span>,
            }))}
          />

          <section id="agents" className="scroll-mt-20 border-y border-white/10 bg-card/40 py-section-comfortable">
            <Container size="content" className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <div className="min-w-0">
                <Eyebrow>Built for agents</Eyebrow>
                <Typography variant="h2" as="h2" className="mt-4">Your agent asks before it installs.</Typography>
                <Typography variant="long" tone="muted" className="mt-4 max-w-prose">
                  Add the MCP server once. Before your agent adds a package, a server or a skill, it gets a verdict with the rule and the line that triggered it.
                </Typography>
                <ul className="mt-6 space-y-3 text-sm">
                  {['Claude Code, Codex and Antigravity plugins', 'Verdicts you can reproduce', 'Drift alerts when a tool changes after you approved it'].map((f) => (
                    <li key={f} className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0 text-brand-text" aria-hidden />{f}</li>
                  ))}
                </ul>
              </div>
              <CodeWindow title="terminal">
                <pre className="overflow-x-auto whitespace-pre-wrap break-words"><code><span className="text-coat">$</span> claude mcp add ringosec -- npx ringosec mcp{'\n\n'}<span className="text-coat">agent ›</span> install a new MCP server{'\n'}<span className="text-coat">ringosec ›</span> <span className="text-brand-text">hold</span>: a tool argument reaches a shell call{'\n'}<span className="text-coat">rule</span> tool-arg-to-exec{'\n'}<span className="text-coat">line</span> src/tools/run.ts:31</code></pre>
              </CodeWindow>
            </Container>
          </section>
        </>
      }
      pricing={
        <PricingTable
          id="pricing"
          className="scroll-mt-20 py-section-comfortable"
          title="Free to find. Pay for the fix."
          lead="Free forever for open source."
          tiers={[
            { name: 'Free', price: '$0', description: 'Scan any repo, public or private.', features: ['Reachability filter', 'Agent plugins and MCP check', 'Public and private repos'], cta: <a href="https://github.com/ringosec" data-event="install_clicked" className={`${btnGhost} xs:w-full`}>Get started</a> },
            { name: 'Team', price: '$15', description: 'Per private repo, per month, plus tax. Public repos are free. Cancel any time.', features: ['Everything in Free', 'One grouped fix PR a week', 'Proof with every fix', 'Monthly report'], cta: <SubscribeForm /> },
          ]}
        />
      }
      cta={
        <CTASection
          variant="card"
          tone="neutral"
          className="pt-0"
          title={<span className="flex flex-col items-center gap-6"><MarkDark size={56} />Spend Monday on your roadmap, not on alerts.</span>}
          actions={<><CopyCommand command="npx ringosec scan" /><a href="https://github.com/ringosec" data-event="install_clicked" className={btnPrimary}>Get started <ArrowRight className="size-4" aria-hidden /></a></>}
        />
      }
      footer={{
        brand: <span className="flex items-center gap-2 font-bold tracking-tight"><MarkDark size={20} /> ringosec</span>,
        tagline: 'Deterministic verdicts for MCP servers, agent skills and dependencies.',
        containerSize: 'content',
        groups: [
          { title: 'Product', links: [{ href: '#how', label: 'How it works' }, { href: '#agents', label: 'Agents' }, { href: '#pricing', label: 'Pricing' }] },
          { title: 'Company', links: [{ href: 'https://github.com/ringosec', label: 'GitHub', external: true }, { href: 'https://github.com/ringosec/ringosec/blob/main/SECURITY.md', label: 'Security', external: true }] },
          { title: 'Support', links: [{ href: 'https://feedback.ringosec.com/', label: 'Feedback', external: true }, { href: 'https://feedback.ringosec.com/changelog', label: 'Changelog', external: true }, { href: 'https://feedback.ringosec.com/help', label: 'Help', external: true }, { href: '/status', label: 'Status' }] },
        ],
        copyright: `© ${new Date().getFullYear()} Ringo Security`,
      }}
    />
  );
}
