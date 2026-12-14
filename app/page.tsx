import { LandingTemplate } from '@/components/ui/templates/landing-template';
import { Hero } from '@/components/ui/patterns/hero';
import { FeatureGrid } from '@/components/ui/patterns/feature-grid';
import { PricingTable } from '@/components/ui/patterns/pricing-table';
import { CTASection } from '@/components/ui/patterns/cta-section';
import { MarkDark } from '@/components/mark';

// ponytail: content inline; move to content/ when a second page needs it.
const steps = [
  { title: 'Find', description: 'Every dependency, MCP server and agent skill in the repo, with known advisories. Free.' },
  { title: 'Filter by reachability', description: 'Only what your code actually calls. Most alerts drop out here. Free.' },
  { title: 'One fix PR a week', description: 'Reached risks and drift, grouped into a single reviewed PR. Team.' },
  { title: 'Prove', description: 'Each fix ships with the call path and the test that shows it holds. Team.' },
  { title: 'Meet agents where they are', description: 'Plugins for Claude Code, Codex and Antigravity, and an MCP server your agent asks before it installs. Free.' },
];

const tiers = [
  { name: 'Free', price: '$0', description: 'Find, filter and agent plugins.', features: ['Public and private repos', 'Reachability filter', 'MCP pre-install check'] },
  { name: 'Team', price: 'Per org', pricePer: '/month', featured: true, description: 'The weekly fix PR.', features: ['Grouped fix PR', 'Proof per fix', 'Webhooks and events'] },
  { name: 'Enterprise', price: 'Talk to us', description: 'For security and platform teams.', features: ['SSO', 'Audit log', 'Private registries'] },
];

export default function Page() {
  return (
    <LandingTemplate
      topbar={{
        logo: (
          <a href="/" className="flex items-center gap-2 font-semibold">
            <MarkDark size={24} /> ringo
          </a>
        ),
        links: [
          { href: '#product', label: 'Product' },
          { href: '#pricing', label: 'Pricing' },
          { href: 'https://github.com/ringosec/ringosec', label: 'GitHub', external: true },
        ],
      }}
      hero={
        <Hero
          eyebrow="Plugins for Claude Code, Codex and Antigravity"
          headline="Keep the code you didn’t write safe and current."
          body="Ringo reads your dependencies, MCP servers and skills, keeps only what your code reaches, and sends one fix PR a week. The hours saved go back to your roadmap."
          actions={<code className="rounded-md border px-4 py-2 font-mono text-sm">npx ringo scan</code>}
        />
      }
      features={<FeatureGrid id="product" title="How Ringo works" features={steps} cols={3} />}
      pricing={<PricingTable id="pricing" title="Pricing" tiers={tiers} cols={3} />}
      cta={<CTASection title="Your agent asks Ringo before it installs." description="Add the MCP server in one line." />}
      footer={{ brand: <span className="font-semibold">ringo</span>, copyright: `© ${new Date().getFullYear()} Ringo Security` }}
    />
  );
}
