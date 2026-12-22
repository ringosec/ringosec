// Support, survey, admin and alert rules against the real migrations, on Node's own SQLite. No network, no install.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker, { probe } from '../../worker.mjs';
import { admin, allowed } from './admin.mjs';
import { desk } from './api.mjs';
import { notify } from './notify.mjs';

const db = new DatabaseSync(':memory:');
const migrations = new URL('../../migrations/', import.meta.url);
for (const file of readdirSync(migrations).sort()) db.exec(readFileSync(new URL(file, migrations), 'utf8'));
// The D1 calls the Worker uses.
const statement = (sql, args = []) => ({
  bind: (...more) => statement(sql, more),
  all: async () => ({ results: db.prepare(sql).all(...args) }),
  first: async () => db.prepare(sql).get(...args) ?? null,
  run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
});
const DB = { prepare: (sql) => statement(sql), batch: async (list) => Promise.all(list.map((s) => s.run())) };
const count = (table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;

let within = true;
let person = true;
const mail = [];
const env = {
  DB,
  FEEDBACK_LIMIT: { limit: async () => ({ success: within }) },
  EMAIL: { send: async (m) => { mail.push(m); } },
  ALERT_TO: 'owner@example.com',
};
const origin = 'https://ringosec.com';

// Public forms.
const send = (path, form, { from = origin, length, method = 'POST', ctx } = {}) => {
  const body = method === 'POST' ? new URLSearchParams(form).toString() : undefined;
  const headers = { origin: from, ...(body !== undefined && { 'content-type': 'application/x-www-form-urlencoded', 'content-length': String(length ?? body.length) }) };
  return desk(new Request(`${origin}/api/${path}`, { method, headers, body }), env, async () => person, ctx);
};
const message = { email: 'dev@example.com', body: 'The scan fails on my repo.' };
const answer = { page: '/help/privacy', answer: 'no', comment: 'Too short.' };

assert.equal((await send('support', message)).status, 201);
assert.equal(count('support_messages'), 1);
assert.equal(mail.length, 1);
assert.ok(!JSON.stringify(mail).includes(message.body) && !JSON.stringify(mail).includes(message.email), 'an alert carries no content');
for (const bad of [{ email: '' }, { email: 'nobody' }, { email: 'a@b.co,c@d.co' }, { email: 'a@b.co?bcc=c@d.co' }, { body: 'short' }, { body: 'a'.repeat(5001) }]) {
  assert.equal((await send('support', { ...message, ...bad })).status, 400, JSON.stringify(bad).slice(0, 40));
}
assert.equal((await send('survey', answer)).status, 201);
assert.equal((await send('survey', { page: '/help/privacy', answer: 'yes' })).status, 201, 'the comment is optional');
for (const bad of [{ answer: 'maybe' }, { page: '/pricing' }, { page: '/help/../x' }, { comment: 'a'.repeat(1001) }]) {
  assert.equal((await send('survey', { ...answer, ...bad })).status, 400, JSON.stringify(bad).slice(0, 40));
}
for (const [path, form] of [['support', message], ['survey', answer]]) {
  assert.equal((await send(path, form, { from: 'https://evil.example' })).status, 403, `cross-site ${path}`);
  assert.equal((await send(path, form, { length: 40_000 })).status, 413);
  assert.equal((await send(path, form, { method: 'GET' })).status, 405);
  person = false;
  assert.equal((await send(path, form)).status, 403, 'failed human check');
  person = true;
  within = false;
  assert.equal((await send(path, form)).status, 429);
  within = true;
}
assert.equal(count('support_messages'), 1, 'nothing refused was stored');
assert.equal(count('survey_answers'), 2);

// A failing alert loses nothing.
const log = console.error;
const quiet = async (work) => { console.error = () => {}; try { return await work(); } finally { console.error = log; } };
const working = env.EMAIL;
env.EMAIL = { send: async () => { throw new Error('expected by this check: mail down'); } };
const waited = [];
assert.equal((await quiet(() => send('support', message, { ctx: { waitUntil: (p) => waited.push(p) } }))).status, 201);
await quiet(() => Promise.all(waited));
assert.equal(waited.length, 1);
assert.equal(count('support_messages'), 2);
env.EMAIL = working;
mail.length = 0;

// The browser counts a line break as one character, the form sends two.
assert.equal((await send('support', { ...message, body: `${'a'.repeat(4990)}${'\r\n'.repeat(5)}b` })).status, 201);
db.exec('DELETE FROM support_messages WHERE length(body) > 4000');

// A flood stops for the day, sends few alerts, and ends by itself.
mail.length = 0;
const kept = [count('support_messages'), count('survey_answers')];
db.exec('SAVEPOINT flood');
for (let i = kept[0]; i < 200; i++) assert.equal((await send('support', message)).status, 201);
assert.equal((await send('support', message)).status, 503);
assert.equal(mail.length, 10 - kept[0]);
assert.match(mail.at(-1).subject, /last alert for today/);
for (let i = kept[1]; i < 2000; i++) db.exec("INSERT INTO survey_answers (page, answer) VALUES ('/help/privacy', 'no')");
assert.equal((await send('survey', answer)).status, 503);
for (const table of ['support_messages', 'survey_answers']) db.exec(`UPDATE ${table} SET created_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-25 hours')`);
assert.equal((await send('support', message)).status, 201, 'support reopens the next day');
assert.equal((await send('survey', answer)).status, 201, 'the survey reopens the next day');
db.exec('ROLLBACK TO flood; RELEASE flood');
assert.deepEqual([count('support_messages'), count('survey_answers')], kept);
mail.length = 0;
await notify({ EMAIL: working }, 'x');
await notify({ ALERT_TO: 'owner@example.com' }, 'x');
assert.equal(mail.length, 0, 'off until both the binding and the address exist');

// The Worker: a new feedback post alerts, a refused one does not.
const post = (title) => {
  const body = new URLSearchParams({ kind: 'idea', title, body: 'Comment on the changed lines.' }).toString();
  return worker.fetch(new Request(`${origin}/api/feedback`, { method: 'POST', body, headers: { origin, 'content-type': 'application/x-www-form-urlencoded', 'content-length': String(body.length) } }), env);
};
assert.equal((await post('no')).status, 400);
assert.equal(mail.length, 0);
assert.equal((await post('Scan pull requests')).status, 201);
assert.equal(mail.length, 1);

// The Worker: alerts on down and recovered, not for a first healthy record or no change.
let up = true;
env.ASSETS = { fetch: async () => new Response('page', { status: up ? 200 : 500, headers: { 'x-from': 'assets' } }) };
const network = globalThis.fetch;
globalThis.fetch = async () => Response.json({ data: [] });
const probed = async () => { mail.length = 0; await probe(env); return mail.map((m) => m.subject); };
assert.deepEqual(await probed(), [], 'first healthy record');
assert.deepEqual(await probed(), [], 'no change');
up = false;
assert.deepEqual(await probed(), ['[Ringo] site is down']);
assert.deepEqual(await probed(), [], 'still down');
up = true;
assert.deepEqual(await probed(), ['[Ringo] site recovered']);

// Access tokens, signed here; the certs URL is answered from memory.
const rsa = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
const pair = await crypto.subtle.generateKey(rsa, true, ['sign', 'verify']);
const stranger = await crypto.subtle.generateKey(rsa, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k1' };
globalThis.fetch = async (url) => {
  assert.equal(String(url), 'https://team.example/cdn-cgi/access/certs');
  return Response.json({ keys: [jwk] });
};
const now = Math.floor(Date.now() / 1000);
const b64 = (value) => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');
const token = async (claims = {}, { key = pair.privateKey, head = {} } = {}) => {
  const data = `${b64({ alg: 'RS256', kid: 'k1', ...head })}.${b64({ iss: 'https://team.example', aud: ['desk'], exp: now + 600, ...claims })}`;
  return `${data}.${Buffer.from(await crypto.subtle.sign(rsa.name, key, new TextEncoder().encode(data))).toString('base64url')}`;
};
Object.assign(env, { ACCESS_TEAM_URL: 'https://team.example/', ACCESS_AUD: 'other, desk' });
const good = await token();
const request = (jwt, path = '/admin', { method = 'GET', from = origin, body } = {}) =>
  new Request(`${origin}${path}`, { method, body, headers: { ...(jwt && { 'cf-access-jwt-assertion': jwt }), origin: from } });

assert.equal(await allowed(request(good), env), true);
const refused = {
  missing: undefined,
  garbage: 'a.b.c',
  forged: await token({}, { key: stranger.privateKey }),
  tampered: good.replace(/\.[^.]+\./, `.${b64({ iss: 'https://team.example', aud: ['desk'], exp: now + 6000 })}.`),
  unsigned: `${b64({ alg: 'none', kid: 'k1' })}.${good.split('.')[1]}.x`,
  'unknown key': await token({}, { head: { kid: 'k2' } }),
  expired: await token({ exp: now - 1 }),
  'no expiry': await token({ exp: undefined }),
  'not yet valid': await token({ nbf: now + 600 }),
  'wrong audience': await token({ aud: ['someone-else'] }),
  'wrong issuer': await token({ iss: 'https://evil.example' }),
};
for (const [name, jwt] of Object.entries(refused)) {
  assert.equal((await quiet(() => admin(request(jwt, '/admin/api/overview'), env))).status, 403, name);
}
for (const unset of [{ ACCESS_TEAM_URL: undefined }, { ACCESS_AUD: undefined }, { ACCESS_AUD: ' , ' }]) {
  assert.equal((await admin(request(good), { ...env, ...unset })).status, 403, `unset ${JSON.stringify(unset)}`);
}
assert.equal((await worker.fetch(request(undefined), env)).status, 403, 'the Worker guards /admin');
assert.equal((await worker.fetch(request(undefined, '/admin/api/overview'), env)).status, 403);

const page = await worker.fetch(request(good), env);
assert.equal(await page.text(), 'page');
assert.equal(page.headers.get('x-from'), 'assets');
assert.equal(page.headers.get('cache-control'), 'no-store');

const call = (path, options) => admin(request(good, `/admin/api/${path}`, options), env);
const overview = await (await call('overview')).json();
assert.equal(overview.posts[0].status, 'pending');
assert.equal(overview.messages.length, 2);
assert.deepEqual({ ...overview.survey[0] }, { page: '/help/privacy', yes: 1, partly: 0, no: 1 });
assert.equal(overview.comments.length, 1);
assert.equal(overview.incidents[0].component, 'site');

const status = (value, more) => ({ method: 'POST', body: JSON.stringify({ status: value }), ...more });
for (const [path, options] of [['posts/1', status('open', { from: 'https://evil.example' })], ['messages/1', status('closed', { from: 'https://evil.example' })], ['messages/1', { method: 'DELETE', from: 'https://evil.example' }]]) {
  assert.equal((await call(path, options)).status, 403, `cross-origin ${options.method} ${path}`);
}
assert.equal(count('support_messages'), 2);
assert.equal((await call('posts/1', status('open'))).status, 200);
assert.equal(db.prepare('SELECT status FROM feedback_posts WHERE id = 1').get().status, 'open');
assert.equal((await call('posts/1', status('deleted'))).status, 400);
assert.equal((await call('messages/1', status('planned'))).status, 400);
assert.equal((await call('messages/1', status('closed'))).status, 200);
assert.equal((await call('messages/1', { method: 'DELETE' })).status, 200);
assert.equal((await call('messages/1', { method: 'DELETE' })).status, 404);
assert.equal((await call('posts/1', { method: 'DELETE' })).status, 405);
assert.equal(count('support_messages'), 1);

globalThis.fetch = network;
console.log('ok   desk: forms, alerts, Access tokens, same-origin admin changes');
