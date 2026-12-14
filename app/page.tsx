import { Topbar } from '@/components/ui/patterns/topbar';
import { Footer } from '@/components/ui/patterns/footer';
import { Container } from '@/components/ui/container';
import { MarkDark } from '@/components/mark';
import { CopyCommand } from '@/components/copy-command';
import { ArrowRight, Check } from 'lucide-react';

// ponytail: content inline; move to content/ when a second page needs it.
const steps = [
  { n: '01', title: 'Find', plan: 'Free', body: 'Every dependency, MCP server and agent skill in the repo, matched against known advisories.' },
  { n: '02', title: 'Filter by reachability', plan: 'Free', body: 'Only what your code actually calls stays. Most alerts drop out here, with the reason shown.' },
  { n: '03', title: 'One fix PR a week', plan: 'Team', body: 'Reached risks and drift, grouped into a single reviewed pull request instead of forty.' },
  { n: '04', title: 'Prove', plan: 'Team', body: 'Each fix ships with the call path it closes and the test that shows it holds.' },
];

const tiers = [
  { name: 'Free', price: '$0', note: 'Forever, and free for open source.', cta: 'Run a scan', features: ['Public and private repos', 'Reachability filter', 'Agent plugins and MCP check'] },
  { name: 'Team', price: 'Per org', note: 'For teams that want the weekly PR.', cta: 'Join the beta', featured: true, features: ['Everything in Free', 'Grouped weekly fix PR', 'Proof per fix', 'Webhooks and events'] },
  { name: 'Enterprise', price: 'Custom', note: 'For security and platform teams.', cta: 'Talk to us', features: ['Everything in Team', 'SSO and audit log', 'Private registries'] },
];

// An illustrative run: counts only, no package names (we never name an open finding in public).
const scan = [
  { t: 'Scanning dependencies, MCP servers and skills', v: '1,307 items' },
  { t: 'Known advisories', v: '214' },
  { t: 'Reached from your code', v: '9', hi: true },
  { t: 'Grouped into', v: '1 pull request', hi: true },
];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-xs uppercase tracking-[0.2em] text-brand-text">{children}</p>;
}

export default function Page() {
  return (
    <div className="min-h-dvh overflow-x-clip bg-background text-foreground">
      <Topbar
        logo={<a href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight"><MarkDark size={26} /> ringosec</a>}
        links={[
          { href: '#how', label: 'How it works' },
          { href: '#agents', label: 'Agents' },
          { href: '#pricing', label: 'Pricing' },
          { href: 'https://github.com/ringosec', label: 'GitHub', external: true },
        ]}
      />

      <main id="main">
        {/* Hero */}
        <section className="relative isolate border-b border-white/10">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" />
          <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[420px] w-[min(900px,100vw)] -translate-x-1/2 rounded-full bg-brand/20 blur-[120px]" />
          <Container size="wide" className="flex flex-col items-center pb-16 pt-20 text-center sm:pb-24 sm:pt-28">
            <a href="#agents" className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-white/30 hover:text-foreground sm:text-sm">
              <span className="size-1.5 rounded-full bg-brand-text" aria-hidden />
              Plugins for Claude Code, Codex and Antigravity
              <ArrowRight className="size-3.5" aria-hidden />
            </a>
            <h1 className="max-w-4xl text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              Keep the code you <span className="text-brand-text">didn’t write</span> safe and current.
            </h1>
            <p className="mt-6 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
              Ringo reads your dependencies, MCP servers and agent skills, keeps only what your code reaches, and sends one fix PR a week. The hours saved go back to your roadmap.
            </p>
            <div className="mt-10 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
              <CopyCommand command="npx ringosec scan" />
              <a href="#pricing" className="inline-flex h-11 items-center gap-2 rounded-lg bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-90">
                Join the Team beta <ArrowRight className="size-4" aria-hidden />
              </a>
            </div>

            {/* Product window */}
            <div className="mt-16 w-full max-w-3xl overflow-hidden rounded-xl border border-white/10 bg-[#0c0c0c] text-left shadow-[0_30px_120px_-20px_rgb(168_85_42/0.35)] sm:mt-20">
              <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
                <span className="size-3 rounded-full bg-white/15" /><span className="size-3 rounded-full bg-white/15" /><span className="size-3 rounded-full bg-white/15" />
                <span className="ml-3 truncate font-mono text-xs text-coat">~/your-repo · example run</span>
              </div>
              <div className="space-y-3 p-5 font-mono text-[13px] leading-relaxed sm:p-6 sm:text-sm">
                <p><span className="text-coat">$</span> npx ringosec scan</p>
                {scan.map((r) => (
                  <div key={r.t} className="flex items-baseline gap-3">
                    <Check className="size-4 shrink-0 translate-y-0.5 text-brand-text" aria-hidden />
                    <span className="min-w-0 flex-1 text-muted-foreground">{r.t}</span>
                    <span className={r.hi ? 'font-semibold text-foreground' : 'text-muted-foreground'}>{r.v}</span>
                  </div>
                ))}
                <p className="border-t border-white/10 pt-3 text-muted-foreground">
                  <span className="text-brand-text">→</span> 205 alerts dropped: the vulnerable code is never called.
                </p>
              </div>
            </div>
          </Container>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-20 border-b border-white/10 py-20 sm:py-28">
          <Container size="wide">
            <div className="max-w-2xl">
              <Eyebrow>How it works</Eyebrow>
              <h2 className="mt-4 text-balance text-3xl font-semibold tracking-tight sm:text-5xl">From two hundred alerts to one pull request.</h2>
            </div>
            <ol className="mt-12 grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((s) => (
                <li key={s.n} className="flex flex-col gap-4 bg-background p-6 sm:p-8">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm text-coat">{s.n}</span>
                    <span className={`rounded-full border px-2 py-0.5 text-xs ${s.plan === 'Free' ? 'border-white/15 text-muted-foreground' : 'border-brand/60 text-brand-text'}`}>{s.plan}</span>
                  </div>
                  <h3 className="text-lg font-semibold">{s.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                </li>
              ))}
            </ol>
          </Container>
        </section>

        {/* Agents */}
        <section id="agents" className="scroll-mt-20 border-b border-white/10 py-20 sm:py-28">
          <Container size="wide" className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <Eyebrow>Built for agents</Eyebrow>
              <h2 className="mt-4 text-balance text-3xl font-semibold tracking-tight sm:text-5xl">Your agent asks Ringo before it installs.</h2>
              <p className="mt-6 max-w-xl text-pretty leading-relaxed text-muted-foreground">
                Add the MCP server once. Before your agent adds a package, a server or a skill, it gets a verdict with the rule and the line that triggered it. No opaque score.
              </p>
              <ul className="mt-8 space-y-3 text-sm">
                {['Claude Code, Codex and Antigravity plugins', 'Deterministic verdicts you can reproduce', 'Drift alerts when a tool changes after you approved it'].map((f) => (
                  <li key={f} className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0 text-brand-text" aria-hidden />{f}</li>
                ))}
              </ul>
            </div>
            <div className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#0c0c0c]">
              <div className="border-b border-white/10 px-4 py-3 font-mono text-xs text-coat">terminal</div>
              <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed sm:p-6 sm:text-sm"><code><span className="text-coat">$</span> claude mcp add ringosec -- npx ringosec mcp{'\n\n'}<span className="text-coat">agent ›</span> install a new MCP server{'\n'}<span className="text-coat">ringosec ›</span> <span className="text-brand-text">hold</span>: a tool argument reaches a shell call{'\n'}        <span className="text-coat">rule</span> tool-arg-to-exec  <span className="text-coat">line</span> src/tools/run.ts:31</code></pre>
            </div>
          </Container>
        </section>

        {/* Pricing */}
        <section id="pricing" className="scroll-mt-20 border-b border-white/10 py-20 sm:py-28">
          <Container size="wide">
            <div className="mx-auto max-w-2xl text-center">
              <Eyebrow>Pricing</Eyebrow>
              <h2 className="mt-4 text-balance text-3xl font-semibold tracking-tight sm:text-5xl">Free to find. Pay for the fix.</h2>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {tiers.map((t) => (
                <div key={t.name} className={`relative flex flex-col rounded-xl border p-6 sm:p-8 ${t.featured ? 'border-brand/70 bg-brand/[0.06]' : 'border-white/10'}`}>
                  {t.featured ? <span className="absolute -top-3 left-6 rounded-full bg-brand px-2.5 py-0.5 text-xs font-medium text-white">Beta</span> : null}
                  <h3 className="text-sm font-medium text-muted-foreground">{t.name}</h3>
                  <p className="mt-3 text-4xl font-semibold tracking-tight">{t.price}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{t.note}</p>
                  <ul className="mt-8 flex-1 space-y-3 text-sm">
                    {t.features.map((f) => <li key={f} className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0 text-brand-text" aria-hidden />{f}</li>)}
                  </ul>
                  <a href="https://github.com/ringosec" className={`mt-8 inline-flex h-10 items-center justify-center rounded-lg text-sm font-medium transition-opacity hover:opacity-90 ${t.featured ? 'bg-foreground text-background' : 'border border-white/15 hover:bg-white/[0.05]'}`}>{t.cta}</a>
                </div>
              ))}
            </div>
          </Container>
        </section>

        {/* Final CTA */}
        <section className="py-24 sm:py-32">
          <Container size="wide" className="flex flex-col items-center text-center">
            <MarkDark size={64} />
            <h2 className="mt-8 max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-5xl">Spend Monday on your roadmap, not on alerts.</h2>
            <div className="mt-10"><CopyCommand command="npx ringosec scan" /></div>
          </Container>
        </section>
      </main>

      <Footer brand={<span className="flex items-center gap-2 font-semibold"><MarkDark size={20} /> ringosec</span>} copyright={`© ${new Date().getFullYear()} Ringo Security`} />
    </div>
  );
}
