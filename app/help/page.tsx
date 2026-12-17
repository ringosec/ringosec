import type { Metadata } from 'next';
import { Container } from '@/components/ui/container';

export const metadata: Metadata = { title: 'Help · Ringo Security', description: 'Install ringosec/scan, what the weekly fix PR contains, pricing, and security.' };

// ponytail: one static page; split into /help/<slug> when there are more than a handful of articles.
const pre = 'overflow-x-auto rounded-md bg-card p-4 text-sm';
const h2 = 'mt-12 text-2xl font-bold tracking-tight';
const h3 = 'mt-6 text-lg font-semibold';

export default function Help() {
  return (
    <Container size="prose" className="py-16 [&_a]:underline [&_p]:mt-4 [&_li]:mt-2">
      <a href="/" className="text-sm">← ringosec.com</a>
      <h1 className="mt-6 text-4xl font-bold tracking-tight">Help</h1>
      <p>Questions or ideas? <a href="https://github.com/ringosec/scan/issues">Open an issue on ringosec/scan</a>. Release notes are on <a href="https://github.com/ringosec/scan/releases">GitHub Releases</a>.</p>

      <h2 id="install" className={h2}>Install the Action</h2>
      <pre className={pre}><code>{`- uses: actions/checkout@v4
- uses: ringosec/scan@v1`}</code></pre>
      <p>Findings show as annotations on the pull request.</p>
      <h3 className={h3}>Inputs</h3>
      <ul className="list-disc pl-6">
        <li><code>path</code> (default <code>.</code>): folder to scan.</li>
        <li><code>fail-on</code> (default <code>none</code>): <code>finding</code> fails the step when there are findings.</li>
      </ul>
      <h3 className={h3}>Code scanning (optional)</h3>
      <p>To see findings in GitHub code scanning, upload the SARIF output:</p>
      <pre className={pre}><code>{`- uses: ringosec/scan@v1
  id: scan
- uses: github/codeql-action/upload-sarif@v3
  with:
    sarif_file: \${{ steps.scan.outputs.sarif }}`}</code></pre>
      <p>That step needs the <code>security-events: write</code> permission.</p>

      <h2 id="weekly-pr" className={h2}>What the weekly fix PR contains</h2>
      <p>On the Team plan, ringosec opens one fix pull request a week.</p>
      <ul className="list-disc pl-6">
        <li><strong>Grouped.</strong> Reached risks and drift go into one reviewed pull request instead of many.</li>
        <li><strong>Only what your code reaches.</strong> Alerts for code your repo never calls are dropped, and each dropped alert shows the reason.</li>
        <li><strong>Proof with every fix.</strong> Each fix names the call path it closes and the test that shows it holds.</li>
      </ul>
      <p>You review and merge it like any other pull request.</p>

      <h2 id="pricing" className={h2}>Pricing</h2>
      <p>Current plans and prices are on <a href="/#pricing">the pricing section</a>.</p>

      <h2 id="security" className={h2}>Security and data handling</h2>
      <p>ringosec/scan runs on your own GitHub Actions runner and makes no network calls. Your code never leaves the runner.</p>
      <p>Verdicts are deterministic: the same input gives the same verdict, so you can rerun a scan and diff it. Every finding names the rule and the line, not a score.</p>
      <p>To report a vulnerability, open the <strong>Security</strong> tab on <a href="https://github.com/ringosec/ringosec">github.com/ringosec/ringosec</a> and choose <strong>Report a vulnerability</strong>. Please don&apos;t open a public issue. We reply within 3 working days.</p>
    </Container>
  );
}
