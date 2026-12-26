// Feedback board API, mounted by the site Worker. Tables: migrations/0002_feedback.sql.
//
// GET    /api/feedback           -> { posts: [{ id, kind, title, body, status, created_at, votes, mine }] }
// POST   /api/feedback           form: kind, title, body -> 201; hidden until approved
// PUT    /api/feedback/:id/vote  -> { votes, mine: true }
// DELETE /api/feedback/:id/vote  -> { votes, mine: false }
//
// ponytail: a voter is a random id in a cookie, so clearing cookies votes again. Use the account id once sign-in exists.

const KINDS = ['idea', 'finding', 'bug'];
const PUBLIC = "('open', 'planned', 'building', 'shipped')";
const VOTABLE = "('open', 'planned', 'building')";
const MAX_PENDING = 200; // a spam flood stops here instead of filling the database

const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', ...headers } });
const fail = (status, error) => json({ error }, status);

function voterOf(request) {
  const match = /(?:^|;\s*)ringo_voter=([0-9a-f-]{36})(?:;|$)/.exec(request.headers.get('cookie') ?? '');
  return match?.[1] ?? null;
}

async function list(env, voter) {
  const { results } = await env.DB.prepare(
    `SELECT p.id, p.kind, p.title, p.body, p.status, p.created_at, COUNT(v.voter) AS votes, COALESCE(MAX(v.voter = ?), 0) AS mine
     FROM feedback_posts p LEFT JOIN feedback_votes v ON v.post_id = p.id
     WHERE p.status IN ${PUBLIC} GROUP BY p.id ORDER BY votes DESC, p.id DESC LIMIT 200`,
  ).bind(voter ?? '').all();
  return json({ posts: results.map((p) => ({ ...p, mine: p.mine === 1 })) });
}

async function post(request, env, human) {
  // Checked before the body is read, so an oversized or unmeasured one is never buffered.
  if (!(Number(request.headers.get('content-length') ?? Infinity) <= 32_000)) return fail(413, 'That is too long.');
  let form;
  try { form = await request.formData(); } catch { return fail(400, 'Send the form fields kind, title and body.'); }
  const kind = String(form.get('kind') ?? '');
  const title = String(form.get('title') ?? '').trim();
  const body = String(form.get('body') ?? '').replaceAll('\r\n', '\n').trim(); // forms send CRLF; maxLength counts LF
  if (!KINDS.includes(kind)) return fail(400, 'Choose what this is about.');
  if (title.length < 5 || title.length > 120) return fail(400, 'Write a title of 5 to 120 characters.');
  if (body.length < 10 || body.length > 2000) return fail(400, 'Write details of 10 to 2,000 characters.');
  if (!(await human(env, form, request.headers.get('cf-connecting-ip')))) return fail(403, 'Could not verify you are human. Try again.');
  const { meta } = await env.DB.prepare(
    `INSERT INTO feedback_posts (kind, title, body) SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM feedback_posts WHERE status = 'pending') < ${MAX_PENDING}`,
  ).bind(kind, title, body).run();
  if (!meta.changes) return fail(503, 'We have many posts waiting for review. Try again later.');
  return json({ ok: true }, 201);
}

async function vote(env, id, voter, on) {
  const ballot = voter ?? crypto.randomUUID();
  const change = on
    ? env.DB.prepare(`INSERT OR IGNORE INTO feedback_votes (post_id, voter) SELECT id, ? FROM feedback_posts WHERE id = ? AND status IN ${VOTABLE}`).bind(ballot, id)
    : env.DB.prepare(`DELETE FROM feedback_votes WHERE voter = ? AND post_id = (SELECT id FROM feedback_posts WHERE id = ? AND status IN ${VOTABLE})`).bind(ballot, id);
  await change.run();
  const row = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM feedback_votes WHERE post_id = p.id) AS votes FROM feedback_posts p WHERE p.id = ? AND p.status IN ${VOTABLE}`,
  ).bind(id).first();
  if (!row) return fail(404, 'That post is not open for votes.');
  const cookie = voter ? {} : { 'set-cookie': `ringo_voter=${ballot}; Path=/api/feedback; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` };
  return json({ votes: row.votes, mine: on }, 200, cookie);
}

/** @param human (env, form, ip) => Promise<boolean>, the site's Turnstile check */
export async function feedback(request, env, human) {
  try {
    const url = new URL(request.url);
    const voteId = /^\/api\/feedback\/(\d{1,9})\/vote$/.exec(url.pathname)?.[1];
    if (!voteId && url.pathname !== '/api/feedback') return fail(404, 'Not found.');
    const voter = voterOf(request);
    if (!voteId && request.method === 'GET') return await list(env, voter);
    if (!(voteId ? ['PUT', 'DELETE'] : ['POST']).includes(request.method)) return fail(405, 'Method not allowed.');
    // Browsers always send Origin on these methods, so another site cannot post or vote for a visitor.
    if (request.headers.get('origin') !== url.origin) return fail(403, 'Use the form on this site.');
    // The IP is only the rate limiter's key. It is never stored.
    const { success } = await env.FEEDBACK_LIMIT.limit({ key: `${voteId ? 'vote' : 'post'}:${request.headers.get('cf-connecting-ip')}` });
    if (!success) return fail(429, 'Too many requests. Wait a minute and try again.');
    return voteId ? await vote(env, Number(voteId), voter, request.method === 'PUT') : await post(request, env, human);
  } catch (e) {
    console.error(e);
    return fail(500, 'Feedback is unavailable. Try again shortly.');
  }
}
