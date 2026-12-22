import type { ReactNode } from 'react';

export type Article = { slug: string; category: string; title: string; summary: string; keywords: string; body: ReactNode };

export const categories = [
  { name: 'Get started', description: 'Add the scan to a repo and read what it finds.' },
  { name: 'Security and privacy', description: 'What the scan sends, and how to reach us about a vulnerability.' },
  { name: 'Plans', description: 'What is free, and what is planned.' },
];

export const articles: Article[] = [
  {
    slug: 'install', category: 'Get started', title: 'Install the Action',
    summary: 'Two lines in a GitHub workflow.',
    keywords: 'setup workflow yaml checkout annotations javascript typescript node_modules skip ignore',
    body: <>
      <pre><code>{`- uses: actions/checkout@v4
- uses: ringosec/scan@v1`}</code></pre>
      <p>It runs security lint rules on the JavaScript and TypeScript files tracked by git, and shows findings as warning annotations with the file, line and rule.</p>
      <p>It skips <code>node_modules</code>, build output, fixtures, type declarations and minified files.</p>
    </>,
  },
  {
    slug: 'inputs', category: 'Get started', title: 'Choose a folder or fail the build',
    summary: 'The path and fail-on inputs.',
    keywords: 'configuration options settings block pull request monorepo error exit',
    body: <>
      <pre><code>{`- uses: ringosec/scan@v1
  with:
    path: packages/api
    fail-on: finding`}</code></pre>
      <ul>
        <li><code>path</code> (default <code>.</code>): folder to scan, relative to the repo root.</li>
        <li><code>fail-on</code> (default <code>none</code>): <code>finding</code> fails the step when there are findings.</li>
      </ul>
    </>,
  },
  {
    slug: 'code-scanning', category: 'Get started', title: 'Send findings to GitHub code scanning',
    summary: 'Upload the SARIF report the scan writes.',
    keywords: 'sarif codeql upload security tab permission security-events',
    body: <>
      <pre><code>{`permissions:
  contents: read
  security-events: write

steps:
  - uses: actions/checkout@v4
  - uses: ringosec/scan@v1
    id: scan
  - uses: github/codeql-action/upload-sarif@v3
    with:
      sarif_file: \${{ steps.scan.outputs.sarif }}`}</code></pre>
      <p>The upload needs the <code>security-events: write</code> permission. This step is optional: without it, findings still show as annotations.</p>
    </>,
  },
  {
    slug: 'privacy', category: 'Security and privacy', title: 'What leaves your runner',
    summary: 'Your code does not.',
    keywords: 'data upload private repo entitlement organization name network telemetry',
    body: <>
      <p>The scan runs on your own GitHub Actions runner, and your code never leaves it.</p>
      <p>On a private repo, the Action may ask <code>ringosec.com/api/entitlement</code> whether the organization has the Team plan. That request sends only the organization name. On a public repo it is never made.</p>
      <p>This website stores what you send it. A <a href="/feedback">feedback</a> post keeps its type, title and details, and is public once we approve it; voting sets one cookie with a random id. A <a href="/support">support</a> message keeps your email address and the message, so we can reply. The answer under a help article keeps the page, your choice and your comment.</p>
      <p>We don&apos;t store your IP address with any of them; it is only used to limit how often one visitor can send.</p>
    </>,
  },
  {
    slug: 'report-a-vulnerability', category: 'Security and privacy', title: 'Report a vulnerability',
    summary: 'Privately, through GitHub.',
    keywords: 'disclosure cve bug bounty contact exploit',
    body: <>
      <p>Open the <strong>Security</strong> tab on <a href="https://github.com/ringosec/ringosec">github.com/ringosec/ringosec</a> and choose <strong>Report a vulnerability</strong>.</p>
      <p>Please don&apos;t open a public issue. We reply within 3 working days.</p>
    </>,
  },
  {
    slug: 'pricing', category: 'Plans', title: 'Pricing',
    summary: 'Free today. Team is planned.',
    keywords: 'cost price billing team plan private repo tax buy subscription',
    body: <>
      <p>The scan is free today. The Team plan is coming: the planned price is $15 per private repo per month, plus tax, and it is not on sale yet. See <a href="/#pricing">pricing</a>.</p>
      <p>On a private repo, the scan runs with or without the Team plan.</p>
    </>,
  },
];
