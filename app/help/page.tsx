import type { Metadata } from 'next';
import { Container } from '@/components/ui/container';
import { Prose } from '@/components/ui/prose';

export const metadata: Metadata = { title: 'Help · Ringo Security', description: 'Install ringosec/scan, what it sends, pricing, and how to report a vulnerability.' };

// ponytail: one static page; split into /help/<slug> when there are more than a handful of articles.
export default function Help() {
  return (
    <Container size="prose" className="py-16" render={<main />}>
      <Prose>
        <a href="/">← ringosec.com</a>
        <h1>Help</h1>
        <p>Questions or ideas? <a href="https://github.com/ringosec/scan/issues">Open an issue on ringosec/scan</a>.</p>

        <h2 id="install">Install the Action</h2>
        <pre><code>{`- uses: actions/checkout@v4
- uses: ringosec/scan@v1`}</code></pre>
        <p>It runs security lint rules on the JavaScript and TypeScript files tracked by git, and shows findings as warning annotations with the file, line and rule. It skips <code>node_modules</code>, build output, fixtures, type declarations and minified files.</p>
        <h3>Inputs</h3>
        <ul>
          <li><code>path</code> (default <code>.</code>): folder to scan, relative to the repo root.</li>
          <li><code>fail-on</code> (default <code>none</code>): <code>finding</code> fails the step when there are findings.</li>
        </ul>
        <h3>Code scanning (optional)</h3>
        <p>To see findings in GitHub code scanning, upload the SARIF output:</p>
        <pre><code>{`- uses: ringosec/scan@v1
  id: scan
- uses: github/codeql-action/upload-sarif@v3
  with:
    sarif_file: \${{ steps.scan.outputs.sarif }}`}</code></pre>
        <p>That step needs the <code>security-events: write</code> permission.</p>

        <h2 id="security">What leaves your runner</h2>
        <p>The scan runs on your own GitHub Actions runner, and your code never leaves it.</p>
        <p>On a private repo, the Action may ask <code>ringosec.com/api/entitlement</code> whether the organization has the Team plan. That request sends only the organization name. On a public repo it is never made.</p>

        <h2 id="pricing">Pricing</h2>
        <p>The scan is free today. The Team plan is coming: the planned price is $15 per private repo per month, plus tax, and it is not on sale yet. See <a href="/#pricing">pricing</a>.</p>
        <p>On a private repo, the scan runs with or without the Team plan.</p>

        <h2 id="report">Report a vulnerability</h2>
        <p>Open the <strong>Security</strong> tab on <a href="https://github.com/ringosec/ringosec">github.com/ringosec/ringosec</a> and choose <strong>Report a vulnerability</strong>. Please don&apos;t open a public issue. We reply within 3 working days.</p>
      </Prose>
    </Container>
  );
}
