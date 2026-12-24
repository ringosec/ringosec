import { GitPullRequest, Radar, ScanSearch, ShieldCheck } from 'lucide-react';

// The home page and /roadmap both read this list, so they cannot disagree.
// Only what ringosec/scan does today is `live`. scripts/check-claims.mjs holds the site to it.
export const steps = [
  { icon: <ScanSearch className="size-5" />, title: 'Scan the code', live: true, body: 'Injection, eval and unsafe MCP tool handlers in your JavaScript and TypeScript, marked on the line in the pull request.' },
  { icon: <Radar className="size-5" />, title: 'Keep what is reached', live: false, body: 'Dependency advisories, cut down to the ones your code actually calls.' },
  { icon: <GitPullRequest className="size-5" />, title: 'One fix PR a week', live: true, body: 'Upgrades for packages with known advisories, grouped into one pull request that opens only if your tests pass.' },
  { icon: <ShieldCheck className="size-5" />, title: 'Prove it', live: false, body: 'Each fix with the call path it closes and the test that shows it holds.' },
];
