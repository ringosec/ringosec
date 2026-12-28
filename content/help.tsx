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
    summary: 'One workflow file.',
    keywords: 'setup workflow yaml checkout annotations javascript typescript node_modules skip ignore',
    body: <>
      <p>Save this as <code>.github/workflows/ringosec.yml</code>:</p>
      <pre><code>{`name: ringosec
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: ringosec/scan@v1`}</code></pre>
      <p>Or let a command write the file: <code>npm install -g --allow-git=all github:ringosec/scan</code>, then <code>ringosec init</code> in your repository. It needs Node 20.19 or later. npm 12 refuses to install from GitHub without <code>--allow-git=all</code>.</p>
      <p>It runs security lint rules on the JavaScript and TypeScript files tracked by git, and shows findings as warning annotations with the file, line and rule.</p>
      <p>It skips <code>node_modules</code>, <code>dist</code>, <code>.next</code>, fixtures, type declarations and minified files.</p>
      <p>It does not check your dependencies. For those, <a href="/help/weekly-fix">set up the weekly fix PR</a>.</p>
    </>,
  },
  {
    slug: 'inputs', category: 'Get started', title: 'Choose a folder or fail the build',
    summary: 'The path, fail-on and changed-only inputs.',
    keywords: 'configuration options settings block pull request monorepo error exit faster changed files',
    body: <>
      <pre><code>{`- uses: ringosec/scan@v1
  with:
    path: packages/api
    fail-on: finding`}</code></pre>
      <ul>
        <li><code>path</code> (default <code>.</code>): folder to scan, relative to the repo root.</li>
        <li><code>fail-on</code> (default <code>none</code>): <code>finding</code> fails the step when there are findings.</li>
        <li><code>changed-only</code> (default <code>false</code>): <code>true</code> scans only the files a pull request changes, which is faster. Set <code>fetch-depth: 2</code> on <code>actions/checkout</code>, so git can tell which files those are.</li>
      </ul>
    </>,
  },
  {
    slug: 'code-scanning', category: 'Get started', title: 'Send findings to GitHub code scanning',
    summary: 'Upload the SARIF report the scan writes.',
    keywords: 'sarif codeql upload security tab permission security-events',
    body: <>
      <pre><code>{`name: ringosec
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
  security-events: write
  actions: read # needed on private repositories
jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: ringosec/scan@v1
        id: scan
      - uses: github/codeql-action/upload-sarif@v4
        if: \${{ !cancelled() && steps.scan.outputs.sarif }}
        continue-on-error: true # without code scanning the upload fails, the job must not
        with:
          sarif_file: \${{ steps.scan.outputs.sarif }}`}</code></pre>
      <p>The upload needs the <code>security-events: write</code> permission, and <code>actions: read</code> on private repositories. Private repositories also need GitHub Code Security turned on; without it, GitHub refuses the upload. This step is optional: without it, findings still show as annotations.</p>
    </>,
  },
  {
    slug: 'weekly-fix', category: 'Get started', title: 'Set up the weekly fix PR',
    summary: 'One workflow file and one repository setting.',
    keywords: 'dependency upgrade advisory osv npm audit dry run schedule pull request permission',
    body: <>
      <p>Once a week it upgrades npm packages that have known advisories, runs your tests, and opens one pull request only if they pass.</p>
      <p>Before you start:</p>
      <ul>
        <li>Your tests run with <code>npm test</code>. To run something else, add <code>test-command:</code> under <code>with:</code> in the workflow file. For several commands, join them with <code>&amp;&amp;</code> and use no pipe, or a failing test can be missed. They get no secrets.</li>
        <li>Your tests run on the Node version in <code>.nvmrc</code>, or on the newest LTS version if there is no such file.</li>
        <li>The command in step 1 needs Node 20.19 or later.</li>
        <li>Your repository must be on github.com. GitHub Enterprise Server is not supported.</li>
        <li>If your organization limits which actions may run, an organization owner has to allow <code>ringosec/*, actions/*</code> first, under <strong>Settings &gt; Actions &gt; General &gt; Policies</strong>.</li>
      </ul>
      <ol>
        <li>Install the command with <code>npm install -g --allow-git=all github:ringosec/scan</code> (npm 12 and later need the flag), then run <code>ringosec init --fix</code> in your repository. It writes <code>.github/workflows/ringosec-fix.yml</code>. Read it, then commit it to your default branch.</li>
        <li>In your repository, open <strong>Settings &gt; Actions &gt; General &gt; Workflow permissions</strong> and turn on <strong>Allow GitHub Actions to create and approve pull requests</strong>. An organization can lock this setting; then an organization owner has to turn it on.</li>
        <li>Start it by hand: on the <strong>Actions</strong> tab, choose <strong>ringosec fix</strong>, then <strong>Run workflow</strong>. The file starts as a dry run: it shows the pull request text and opens nothing.</li>
        <li>To get real pull requests, change <code>dry-run: true</code> to <code>dry-run: false</code> in that file and commit it.</li>
      </ol>
      <p>To copy the file by hand instead, take it from <a href="https://github.com/ringosec/scan">the ringosec/scan repository</a>.</p>
      <p>It needs a <code>package-lock.json</code> with lockfileVersion 2 or 3. It takes only versions at least 7 days old. CI on the pull request waits until someone clicks <strong>Approve workflows to run</strong>.</p>
      <p>Major upgrades are off by default. To try them, add a second job to the workflow file: a copy of the first with another name and <code>major: true</code> under <code>with:</code>. Each week it tries one major upgrade of a package in your <code>package.json</code> that has an advisory, and opens it as a pull request of its own if your tests pass. Read the package&apos;s changelog before you merge: tests do not cover everything.</p>
      <p>An upgrade whose tests failed is not tried again until the package or your code changes. Critical ones and malware always are, and so is everything when you start the workflow by hand. This needs the <code>actions: read</code> permission. An older workflow file may not have it: it still works without it, but every upgrade is tried each week.</p>
      <p>No pull request is opened for private packages that need a token, or for a project with a git or file dependency. In a public repository, GitHub turns off scheduled workflows after 60 days without activity; you can turn this one on again on the <strong>Actions</strong> tab.</p>
      <p>To stop it, see <a href="/help/turn-off-weekly-fix">Pause or turn off the weekly fix</a>.</p>
    </>,
  },
  {
    slug: 'turn-off-weekly-fix', category: 'Get started', title: 'Pause or turn off the weekly fix',
    summary: 'Stop it for a while, or remove it.',
    keywords: 'pause disable remove uninstall stop cancel closed pull request offered again',
    body: <>
      <h2>Pause it</h2>
      <p>On the <strong>Actions</strong> tab, choose <strong>ringosec fix</strong>, then <strong>…</strong> and <strong>Disable workflow</strong>.</p>
      <h2>Turn it off</h2>
      <ol>
        <li>Delete <code>.github/workflows/ringosec-fix.yml</code> and commit.</li>
        <li>Close the open pull request and delete its branch, <code>ringosec/fix</code>. For a subfolder, the name may end in <code>-dir-…</code>.</li>
        <li>If nothing else needs it, turn <strong>Allow GitHub Actions to create and approve pull requests</strong> back off in <strong>Settings &gt; Actions &gt; General &gt; Workflow permissions</strong>.</li>
      </ol>
      <p>The weekly fix sends us nothing, so there is nothing to delete on our side.</p>
      <h2>Get a closed upgrade offered again</h2>
      <p>If you close its pull request without merging, those versions are not offered again. To get one again, edit that pull request&apos;s description and delete the package from its last line.</p>
    </>,
  },
  {
    slug: 'claude-code-plugin', category: 'Get started', title: 'Check packages in Claude Code',
    summary: 'A free plugin that looks up npm packages before your agent installs them.',
    keywords: 'plugin claude code agent hook malware blocked install npm pnpm yarn bun remove uninstall disable',
    body: <>
      <p>When Claude Code is about to run an install command, the plugin looks the packages up first. It is free. It needs <code>node</code> 18 or newer.</p>
      <h2>Install it</h2>
      <pre><code>claude plugin marketplace add ringosec/scan{'\n'}claude plugin install ringosec@ringosec</code></pre>
      <h2>What you see</h2>
      <ul>
        <li><strong>Blocked:</strong> a version with a malware report. The install does not run, and the message names the package and the report.</li>
        <li><strong>Warning:</strong> another known advisory, an install script, a version published less than 72 hours ago, or a name that is not on the public npm registry. The install can still run.</li>
      </ul>
      <p>The plugin never approves a command for you. If a lookup fails or takes too long, the command still runs and you get a &quot;not checked&quot; warning. If you believe a block is wrong, run the install yourself.</p>
      <h2>What it sends</h2>
      <p>The names and versions of the packages being installed go to <code>api.osv.dev</code> and <code>registry.npmjs.org</code>. Nothing is sent to Ringo Security.</p>
      <h2>What it does not catch</h2>
      <p>It is a seat belt for ordinary installs, not a sandbox. Installs inside scripts are one example of what it misses. Read <a href="https://github.com/ringosec/scan/blob/main/plugin/README.md#what-it-does-not-catch">the full list</a>.</p>
      <h2>Remove it</h2>
      <pre><code>claude plugin uninstall ringosec@ringosec</code></pre>
    </>,
  },
  {
    slug: 'commands', category: 'Get started', title: 'Check a branch or your history by hand',
    summary: 'Three commands that answer in your terminal, with nothing to set up in the repository.',
    keywords: 'command line terminal cli new packages branch age done fix finished agent were we hit malware history lockfile',
    body: <>
      <p>Install the command once. It needs Node 20.19 or later:</p>
      <pre><code>npm install -g --allow-git=all github:ringosec/scan</code></pre>
      <p>Then run any of them inside your git repository. They change no files themselves.</p>
      <h2>What does this branch add?</h2>
      <pre><code>ringosec new --base origin/main</code></pre>
      <p>It lists the packages your branch adds to the lockfile, how old each version is, and any known advisory. It prints nothing when there is nothing to list.</p>
      <p>The names and versions of added and changed packages go to <code>api.osv.dev</code>. The names of the listed packages go to <code>registry.npmjs.org</code>.</p>
      <h2>Is this security fix finished?</h2>
      <pre><code>ringosec done --base origin/main</code></pre>
      <p>Run it in the top folder of the repository, yourself or from a coding agent. It scans the files you changed since your branch started, also before you commit, and then runs <code>npm test</code>. That runs your project&apos;s own code, as when you start the tests yourself. For another test command, add <code>--test &quot;your command&quot;</code>.</p>
      <p>The first line is the answer:</p>
      <ul>
        <li><strong>Done:</strong> a finding is gone, nothing is new and the tests pass.</li>
        <li><strong>Not done:</strong> it says what is still wrong, and the next step.</li>
        <li><strong>Needs a person:</strong> the finding is gone, but in a way someone should look at, such as a rule that was turned off or a test that was changed.</li>
        <li><strong>Not checked:</strong> a check could not run, so there is no answer.</li>
      </ul>
      <h2>Did we ever install a malicious version?</h2>
      <pre><code>ringosec were-we-hit</code></pre>
      <p>It searches every lockfile version in the git history of every branch on your machine for known malware, also when it was removed since, and names the commits where it came in and went out. An install that bypassed the lockfile leaves no trace in git, so it is not found.</p>
      <p>The package names and versions go to <code>api.osv.dev</code>. To look for one exact version, add <code>--package name@version</code>: that search sends nothing.</p>
    </>,
  },
  {
    slug: 'privacy', category: 'Security and privacy', title: 'What Ringo sends',
    summary: 'Package names and versions, never your source code.',
    keywords: 'data upload leaves runner private repo network telemetry osv npm registry plugin terminal',
    body: <>
      <p>The scan and the weekly fix PR run on your own GitHub Actions runner. The plugin and the terminal scan run on your own machine. None of them sends your source code anywhere, on public or private repos.</p>
      <ul>
        <li><strong>The code scan in the Action</strong> sends nothing.</li>
        <li><strong>The weekly fix PR</strong> sends package names and versions to <code>api.osv.dev</code> and the npm registry.</li>
        <li><strong>The Claude Code plugin</strong> sends the names and versions of the packages being installed to <code>api.osv.dev</code>, and their names to the public npm registry.</li>
        <li><strong>A scan in your terminal</strong> sends the package names and versions in your lockfile to <code>api.osv.dev</code>. The check for new packages also sends their names to the public npm registry.</li>
      </ul>
      <p>The names of private packages in your lockfile are sent too. None of these sends anything to Ringo.</p>
      <p>The weekly fix runs your tests next to the code of the new package versions. A hostile package could read your source during that job and send it out. That job gets no secrets.</p>
      <p>This website stores what you send it. A <a href="/feedback">feedback</a> post keeps its type, title and details, and is public once we approve it; voting sets one cookie with a random id. A <a href="/support">support</a> message keeps your email address and the message, so we can reply. The answer under a help article keeps the page, your choice and your comment.</p>
      <p>We don&apos;t store your IP address with any of them; it is only used to limit how often one visitor can send.</p>
      <p>This website also uses PostHog for analytics. It records page views, page leaves, clicks and form submissions, with the page address, referrer, browser and device, and PostHog receives your IP address. It keeps an id in your browser, in local storage and in a cookie that lasts 365 days.</p>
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
    summary: 'Free, on public and private repos.',
    keywords: 'cost price billing plan private repo buy subscription',
    body: <>
      <p>Ringo is free on public and private repos. Nothing is on sale.</p>
    </>,
  },
];
