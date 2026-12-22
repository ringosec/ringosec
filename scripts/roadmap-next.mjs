// Picks the roadmap loop's next task. Prints one JSON line: { action, reason, ... }.
//   gh api graphql -F query=@scripts/roadmap-next.graphql | node scripts/roadmap-next.mjs
// action is fix-pr, stop, take or none (exit 0), or error (exit 1: the read failed, so do nothing).
// This file never calls GitHub: the read stays a visible `gh` command, so local rate limits see it.
import { realpathSync } from 'node:fs';
import { text } from 'node:stream/consumers';
import { fileURLToPath } from 'node:url';

const TRUSTED = ['ofri-peretz']; // the loop runs as this account too
const BRANCH = 'roadmap/'; // the loop names its branches roadmap/<issue>-<slug>
const MAX_OPEN_PRS = 2;
const PRIORITIES = ['P0', 'P1', 'P2', 'P3'];

const has = (item, label) => item.labels.nodes.some((l) => l.name === label);
const trusted = (item) => TRUSTED.includes(item.author?.login); // a deleted account has no author
const older = (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt);
const rank = (issue) => {
  const i = PRIORITIES.findIndex((p) => has(issue, p));
  return i === -1 ? PRIORITIES.length : i; // no priority label sorts last
};
const unblocks = (issue) => issue.blocking.nodes.filter((n) => n?.state === 'OPEN').length;

// Why an issue cannot be taken, or undefined when it can.
const skipReason = (issue) => {
  if (!has(issue, 'ready')) return 'not-ready';
  if (!trusted(issue)) return 'untrusted';
  if (has(issue, 'needs-ofri')) return 'needs-ofri';
  if (issue.assignees.nodes.length > 0) return 'claimed';
  // Counts closed blockers against the total, so one we cannot see still blocks.
  const { nodes, totalCount } = issue.blockedBy;
  if (nodes.filter((n) => n?.state === 'CLOSED').length < totalCount) return 'blocked';
};

const failure = (pr) => {
  const state = pr.commits.nodes[0]?.commit.statusCheckRollup?.state;
  if (state === 'FAILURE' || state === 'ERROR') return 'has failing checks';
  if (pr.mergeable === 'CONFLICTING') return 'has merge conflicts';
};

/** Pure: takes the GraphQL response, returns the decision. Throws when the read is not complete. */
export function pickNext({ data, errors }) {
  if (errors?.length) throw new Error(`GitHub: ${errors[0].message}`);
  const { issues } = data.repository;
  // ponytail: one page of 100, add paging when the queue is ever that long
  if (issues.pageInfo.hasNextPage || data.search.pageInfo.hasNextPage) {
    throw new Error('more than 100 results, the read is not complete');
  }

  const open = data.search.nodes.filter((pr) => trusted(pr) && pr.headRefName.startsWith(BRANCH)).sort(older);
  const failing = open.find((pr) => failure(pr) && !has(pr, 'needs-ofri'));
  if (failing) {
    const { number, title, url, headRefName: branch, repository } = failing;
    return {
      action: 'fix-pr',
      reason: `the loop's open PR ${failure(failing)}`,
      pr: { repo: repository.nameWithOwner, number, title, url, branch },
    };
  }
  if (open.length >= MAX_OPEN_PRS) {
    return {
      action: 'stop',
      reason: `${open.length} loop PRs are open, the limit is ${MAX_OPEN_PRS}`,
      prs: open.map((pr) => pr.url),
    };
  }

  const skipped = {};
  const candidates = issues.nodes.filter((issue) => {
    const why = skipReason(issue);
    if (why) (skipped[why] ??= []).push(issue.number);
    return !why;
  });
  const [top] = candidates.sort((a, b) => rank(a) - rank(b) || unblocks(b) - unblocks(a) || older(a, b));
  if (!top) return { action: 'none', reason: 'no issue is ready to take', skipped };
  const { number, title, url, body } = top;
  const reason = `${PRIORITIES[rank(top)] ?? 'no priority'}, unblocks ${unblocks(top)}, first of ${candidates.length}`;
  return { action: 'take', reason, issue: { number, title, url, body }, skipped };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(JSON.stringify(pickNext(JSON.parse(await text(process.stdin)))));
  } catch (error) {
    console.log(JSON.stringify({ action: 'error', reason: error.message }));
    process.exitCode = 1;
  }
}
