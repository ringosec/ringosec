// node --test scripts/roadmap-next.test.mjs
// Issues 2 to 6 in the fixture are P0 and each breaks exactly one rule, so dropping that rule makes it the pick.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { pickNext } from './roadmap-next.mjs';

const file = (path) => fileURLToPath(new URL(path, import.meta.url));
const raw = readFileSync(file('./fixtures/roadmap-next.json'), 'utf8');

/** The fixture edited by `edit(issuesByNumber, prsByNumber)`, then cut down to these issues (null: all). */
const pick = (issues = null, edit = () => {}) => {
  const input = JSON.parse(raw);
  const { repository, search } = input.data;
  const byNumber = (nodes) => Object.fromEntries(nodes.map((n) => [n.number, n]));
  edit(byNumber(repository.issues.nodes), byNumber(search.nodes));
  if (issues) repository.issues.nodes = repository.issues.nodes.filter((i) => issues.includes(i.number));
  return pickNext(input);
};
const checks = (pr, state) => {
  pr.commits.nodes[0].commit.statusCheckRollup = state && { state };
};

test('the whole fixture: takes the right issue and says why', () => {
  assert.deepEqual(pick(), {
    action: 'take',
    reason: 'P1, unblocks 2, first of 5',
    issue: {
      number: 8,
      title: 'P1 that unblocks two, older',
      url: 'https://github.com/ringosec/ringosec/issues/8',
      body: 'Goal: example 8\nProof: npm test\nRepo: ringosec/ringosec',
    },
    skipped: { untrusted: [2], 'not-ready': [3], blocked: [4], claimed: [5], 'needs-ofri': [6] },
  });
});

for (const [number, why] of [[2, 'untrusted'], [3, 'not-ready'], [4, 'blocked'], [5, 'claimed'], [6, 'needs-ofri']]) {
  test(`never takes an issue that is ${why}`, () => {
    const result = pick([number]);
    assert.equal(result.action, 'none');
    assert.deepEqual(result.skipped, { [why]: [number] });
  });
}

test('an issue from a deleted account is untrusted', () => {
  assert.equal(pick([10], (i) => { i[10].author = null; }).action, 'none');
});

test('a blocker we cannot see still blocks', () => {
  assert.equal(pick([10], (i) => { i[10].blockedBy = { totalCount: 1, nodes: [] }; }).action, 'none');
  assert.equal(pick([10], (i) => { i[10].blockedBy = { totalCount: 1, nodes: [null] }; }).action, 'none');
});

test('sorts P0 to P3 first, whatever else an issue unblocks', () => {
  assert.equal(pick([1, 10]).issue.number, 10);
  assert.equal(pick([7, 10]).issue.number, 7);
  assert.equal(pick([7, 10], (i) => { i[10].labels.nodes[1].name = 'P0'; }).issue.number, 10);
});

test('an issue with no priority label comes last', () => {
  const noPriority = (i) => { i[7].labels.nodes = [{ name: 'ready' }]; };
  assert.equal(pick([1, 7], noPriority).issue.number, 1);
  assert.equal(pick([7], noPriority).reason, 'no priority, unblocks 1, first of 1');
});

test('then most open issues unblocked, not counting closed ones', () => {
  assert.equal(pick([7, 9]).issue.number, 9); // 7 is older and links three, but only one is open
});

test('then oldest', () => {
  assert.equal(pick([8, 9]).issue.number, 8); // the fixture lists 9 first
});

for (const state of ['FAILURE', 'ERROR']) {
  test(`fixes its own PR before new work when checks are ${state}`, () => {
    assert.deepEqual(pick(null, (_, p) => checks(p[20], state)), {
      action: 'fix-pr',
      reason: "the loop's open PR has failing checks",
      pr: {
        repo: 'ringosec/ringosec',
        number: 20,
        title: 'Example PR 20',
        url: 'https://github.com/ringosec/ringosec/pull/20',
        branch: 'roadmap/11-example',
      },
    });
  });
}

test('a merge conflict counts as failing', () => {
  const result = pick(null, (_, p) => { p[20].mergeable = 'CONFLICTING'; });
  assert.equal(result.action, 'fix-pr');
  assert.match(result.reason, /merge conflicts/);
});

test('pending or missing checks are not a failure', () => {
  assert.equal(pick(null, (_, p) => checks(p[20], 'PENDING')).action, 'take');
  assert.equal(pick(null, (_, p) => checks(p[20], null)).action, 'take');
  assert.equal(pick(null, (_, p) => { p[20].commits.nodes = []; }).action, 'take');
});

test('leaves alone a failing PR that is not on a loop branch, not trusted, or waits on a human', () => {
  assert.equal(pick(null, (_, p) => checks(p[21], 'FAILURE')).action, 'take');
  assert.equal(pick(null, (_, p) => { checks(p[20], 'FAILURE'); p[20].author.login = 'outsider'; }).action, 'take');
  assert.equal(pick(null, (_, p) => { checks(p[20], 'FAILURE'); p[20].labels.nodes = [{ name: 'needs-ofri' }]; }).action, 'take');
});

const twoOpen = (_, p) => { p[21].headRefName = 'roadmap/12-example'; };

test('stops at two open loop PRs', () => {
  const result = pick(null, twoOpen);
  assert.equal(result.action, 'stop');
  assert.equal(result.reason, '2 loop PRs are open, the limit is 2');
  assert.deepEqual(result.prs, [
    'https://github.com/ringosec/ringosec/pull/20',
    'https://github.com/ringosec/ringosec/pull/21',
  ]);
});

test('with two open, still fixes the failing one, oldest first', () => {
  assert.equal(pick(null, (i, p) => { twoOpen(i, p); checks(p[21], 'FAILURE'); }).pr.number, 21);
  const bothFail = (i, p) => {
    twoOpen(i, p);
    checks(p[20], 'FAILURE');
    checks(p[21], 'FAILURE');
    p[21].createdAt = '2026-01-01T00:00:00Z';
  };
  assert.equal(pick(null, bothFail).pr.number, 21);
});

test('refuses a read that failed or is not complete', () => {
  assert.throws(() => pickNext({ ...JSON.parse(raw), errors: [{ message: 'boom' }] }), /boom/);
  for (const part of [(d) => d.repository.issues, (d) => d.search]) {
    const cut = JSON.parse(raw);
    part(cut.data).pageInfo.hasNextPage = true;
    assert.throws(() => pickNext(cut), /not complete/);
  }
});

const run = (input) => {
  const { status, stdout } = spawnSync(process.execPath, [file('./roadmap-next.mjs')], { input, encoding: 'utf8', timeout: 10_000 });
  return { status, result: JSON.parse(stdout) }; // throws unless stdout is exactly one JSON value
};

test('command line: one JSON result, exit 0 when nothing is ready, exit 1 when the read failed', () => {
  assert.equal(run(raw).result.issue.number, 8);
  const empty = JSON.parse(raw);
  empty.data.repository.issues.nodes = [];
  assert.deepEqual(run(JSON.stringify(empty)), {
    status: 0,
    result: { action: 'none', reason: 'no issue is ready to take', skipped: {} },
  });
  const failed = run('');
  assert.equal(failed.status, 1);
  assert.equal(failed.result.action, 'error');
});
