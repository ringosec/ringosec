// The board's rules against the real migration, on Node's own SQLite. No network, no install.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { feedback } from './api.mjs';

const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('../../migrations/0002_feedback.sql', import.meta.url), 'utf8'));
// The three D1 calls api.mjs uses.
const DB = { prepare: (sql) => ({ bind: (...args) => ({
  all: async () => ({ results: db.prepare(sql).all(...args) }),
  first: async () => db.prepare(sql).get(...args) ?? null,
  run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
}) }) };
let allowed = true;
let person = true;
const env = { DB, FEEDBACK_LIMIT: { limit: async () => ({ success: allowed }) } };

const origin = 'https://ringosec.com';
const call = (method, path = '', { form, cookie, from = origin, length } = {}) => {
  const body = form && new URLSearchParams(form).toString();
  const headers = { origin: from, ...(cookie && { cookie }), ...(form && { 'content-type': 'application/x-www-form-urlencoded', 'content-length': String(length ?? body.length) }) };
  return feedback(new Request(`${origin}/api/feedback${path}`, { method, headers, body }), env, async () => person);
};
const posts = async (cookie) => (await (await call('GET', '', { cookie })).json()).posts;
const good = { kind: 'idea', title: 'Scan pull requests', body: 'Comment on the changed lines.' };

assert.equal((await call('POST', '', { form: good })).status, 201);
assert.deepEqual(await posts(), [], 'a new post is hidden until approved');
assert.equal((await call('PUT', '/1/vote')).status, 404, 'a hidden post takes no votes');
db.exec("UPDATE feedback_posts SET status = 'open' WHERE id = 1");
assert.equal((await posts())[0].title, good.title);

const first = await call('PUT', '/1/vote');
assert.deepEqual(await first.json(), { votes: 1, mine: true });
const setCookie = first.headers.get('set-cookie');
assert.match(setCookie, /HttpOnly; Secure; SameSite=Lax/);
const cookie = setCookie.split(';')[0];
assert.equal((await (await call('PUT', '/1/vote', { cookie })).json()).votes, 1, 'one vote per browser');
assert.equal((await (await call('PUT', '/1/vote')).json()).votes, 2, 'another browser counts');
assert.equal((await posts(cookie))[0].mine, true);
assert.equal((await posts())[0].mine, false);
assert.deepEqual(await (await call('DELETE', '/1/vote', { cookie })).json(), { votes: 1, mine: false });

for (const bad of [{ kind: 'x' }, { title: 'abc' }, { title: 'a'.repeat(121) }, { body: 'short' }, { body: 'a'.repeat(2001) }]) {
  assert.equal((await call('POST', '', { form: { ...good, ...bad } })).status, 400, JSON.stringify(bad).slice(0, 40));
}
// A browser sends each line break as CRLF; the box counts it as one character.
const lines = (n) => ({ ...good, body: `${'a\n'.repeat(40)}${'b'.repeat(n - 80)}`.replaceAll('\n', '\r\n') });
assert.equal((await call('POST', '', { form: lines(1999) })).status, 201, '1,999 characters over 40 lines');
assert.equal((await call('POST', '', { form: lines(2001) })).status, 400, '2,001 characters over 40 lines');
assert.equal((await call('POST', '', { form: good, length: 40_000 })).status, 413);
assert.equal((await call('POST', '', { form: good, from: 'https://evil.example' })).status, 403, 'cross-site post');
assert.equal((await call('PUT', '/1/vote', { from: 'https://evil.example' })).status, 403, 'cross-site vote');
assert.equal((await call('DELETE')).status, 405);
person = false;
assert.equal((await call('POST', '', { form: good })).status, 403, 'failed human check');
person = true;
allowed = false;
assert.equal((await call('POST', '', { form: good })).status, 429);
assert.equal((await call('PUT', '/1/vote')).status, 429);
allowed = true;

db.exec("UPDATE feedback_posts SET status = 'shipped' WHERE id = 1");
assert.equal((await call('PUT', '/1/vote', { cookie })).status, 404, 'shipped posts are closed for votes');
assert.equal((await posts()).length, 1, 'but still listed');

const add = db.prepare("INSERT INTO feedback_posts (kind, title, body) VALUES ('bug', 'filler', 'filler')");
for (let i = 0; i < 200; i++) add.run();
assert.equal((await call('POST', '', { form: good })).status, 503, 'pending cap');

env.DB = { prepare() { throw new Error('expected by this check: database down'); } };
const log = console.error;
console.error = () => {};
assert.equal((await call('GET')).status, 500);
console.error = log;
console.log('ok   feedback: moderation, one vote per browser, limits, same-origin writes');
