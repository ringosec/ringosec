// Public routes: POST /api/support and POST /api/survey.
import { notify } from './notify.mjs';

// Per rolling day, so a flood ends by itself instead of closing the form for good.
// ponytail: one visitor can still use up a day; the Turnstile widget is the real fix.
const MESSAGES_A_DAY = 200;
const ANSWERS_A_DAY = 2000;
const ALERTS_A_DAY = 10; // a flood must not become a flood of email
const today = (table) => `(SELECT COUNT(*) FROM ${table} WHERE created_at > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 day'))`;
const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const fail = (status, error) => json({ error }, status);
const text = (form, name) => { const v = form.get(name); return typeof v === 'string' ? v.replaceAll('\r\n', '\n').trim() : ''; }; // forms send CRLF; maxLength counts LF

export async function desk(request, env, human, ctx) {
  const url = new URL(request.url);
  if (request.method !== 'POST') return fail(405, 'Use POST.');
  if (request.headers.get('origin') !== url.origin) return fail(403, 'Use the form on this site.');
  if (!(Number(request.headers.get('content-length') ?? Infinity) <= 32_000)) return fail(413, 'That is too long.');
  const ip = request.headers.get('cf-connecting-ip');
  const kind = url.pathname === '/api/support' ? 'support' : url.pathname === '/api/survey' ? 'survey' : null;
  if (!kind) return fail(404, 'Not found.');
  try {
    // The address is only the limiter's key; it is never stored.
    if (env.FEEDBACK_LIMIT && !(await env.FEEDBACK_LIMIT.limit({ key: `${kind}:${ip}` })).success) return fail(429, 'Too many at once. Try again in a minute.');
    let form;
    try { form = await request.formData(); } catch { return fail(400, 'Could not read the form.'); }
    if (!(await human(env, form, ip))) return fail(403, 'Could not verify you are human. Try again.');
    return kind === 'support' ? await support(env, form, ctx) : await survey(env, form);
  } catch (error) {
    console.error(`${kind} failed:`, error?.message);
    return fail(500, 'Could not save that. Try again shortly.');
  }
}

async function support(env, form, ctx) {
  const email = text(form, 'email');
  const body = text(form, 'body');
  if (email.length > 254 || !/^[^\s@<>"?&,;:]+@[^\s@<>"?&,;:]+\.[^\s@<>"?&,;:]+$/.test(email)) return fail(400, 'Enter an email address we can reply to.');
  if (body.length < 10 || body.length > 5000) return fail(400, 'Write between 10 and 5,000 characters.');
  const { meta } = await env.DB.prepare(
    `INSERT INTO support_messages (email, body) SELECT ?, ? WHERE ${today('support_messages')} < ${MESSAGES_A_DAY}`,
  ).bind(email, body).run();
  if (!meta.changes) return fail(503, 'We are getting too many messages right now. Try again tomorrow.');
  const { n } = await env.DB.prepare(`SELECT ${today('support_messages')} AS n`).bind().first();
  if (n > ALERTS_A_DAY) return json({ ok: true }, 201);
  const sent = notify(env, n === ALERTS_A_DAY ? 'New support message (last alert for today, check the page)' : 'New support message');
  if (ctx?.waitUntil) ctx.waitUntil(sent); else await sent;
  return json({ ok: true }, 201);
}

async function survey(env, form) {
  const page = text(form, 'page');
  const answer = text(form, 'answer');
  const comment = text(form, 'comment');
  if (!/^\/help\/[a-z0-9-]{1,80}$/.test(page) || !['yes', 'partly', 'no'].includes(answer)) return fail(400, 'Pick one of the answers.');
  if (comment.length > 1000) return fail(400, 'Keep the comment under 1,000 characters.');
  const { meta } = await env.DB.prepare(
    `INSERT INTO survey_answers (page, answer, comment) SELECT ?, ?, ? WHERE ${today('survey_answers')} < ${ANSWERS_A_DAY}`,
  ).bind(page, answer, comment).run();
  if (!meta.changes) return fail(503, 'We are getting too many answers right now. Try again tomorrow.');
  return json({ ok: true }, 201);
}
