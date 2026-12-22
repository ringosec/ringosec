// The private page and its API, both under /admin so one Cloudflare Access
// application covers them. The Worker checks the Access token itself as well, and
// refuses everyone while ACCESS_TEAM_URL or ACCESS_AUD is unset.
const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const fail = (status, error) => json({ error }, status);
const decode = (part) => Uint8Array.from(atob(part.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const parse = (part) => JSON.parse(new TextDecoder().decode(decode(part)));

const cache = new Map(); // issuer -> { at, keys }
async function signingKey(issuer, kid) {
  let hit = cache.get(issuer);
  // ponytail: a rotated key can take up to 5 minutes to be accepted; Access overlaps old and new keys
  if (!hit || Date.now() - hit.at > 300_000) {
    const response = await fetch(`${issuer}/cdn-cgi/access/certs`);
    if (!response.ok) throw new Error(`certs answered ${response.status}`);
    hit = { at: Date.now(), keys: (await response.json()).keys };
    cache.set(issuer, hit);
  }
  return hit.keys.find((key) => key.kid === kid);
}

export async function allowed(request, env, now = Date.now() / 1000) {
  const issuer = env.ACCESS_TEAM_URL?.replace(/\/+$/, '');
  const audiences = (env.ACCESS_AUD ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!issuer || !audiences.length || !token) return false;
  try {
    const [head, body, signature, extra] = token.split('.');
    if (!signature || extra !== undefined) return false;
    const { alg, kid } = parse(head);
    if (alg !== 'RS256' || !kid) return false;
    const jwk = await signingKey(issuer, kid);
    if (!jwk) return false;
    const rsa = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, rsa, false, ['verify']);
    if (!(await crypto.subtle.verify(rsa.name, key, decode(signature), new TextEncoder().encode(`${head}.${body}`)))) return false;
    const claims = parse(body);
    return claims.iss === issuer
      && [claims.aud].flat().some((aud) => audiences.includes(aud))
      && typeof claims.exp === 'number' && claims.exp > now
      && (claims.nbf === undefined || claims.nbf <= now + 60);
  } catch (error) {
    console.error('access check failed:', error?.message);
    return false;
  }
}

const POST_STATUS = ['pending', 'open', 'planned', 'building', 'shipped', 'declined'];

export async function admin(request, env) {
  const url = new URL(request.url);
  if (!(await allowed(request, env))) return new Response('Not allowed.', { status: 403, headers: { 'cache-control': 'no-store', 'content-type': 'text/plain' } });
  if (!url.pathname.startsWith('/admin/api')) {
    const asset = await env.ASSETS.fetch(request);
    const page = new Response(asset.body, asset);
    page.headers.set('cache-control', 'no-store');
    return page;
  }
  try {
    if (url.pathname === '/admin/api/overview' && request.method === 'GET') return json(await overview(env));
    const match = /^\/admin\/api\/(posts|messages)\/(\d{1,12})$/.exec(url.pathname);
    if (!match) return fail(404, 'Not found.');
    if (request.headers.get('origin') !== url.origin) return fail(403, 'Use the private page.');
    const [, what, id] = match;
    if (request.method === 'DELETE' && what === 'messages') return changed(await env.DB.prepare('DELETE FROM support_messages WHERE id = ?').bind(Number(id)).run());
    if (request.method !== 'POST') return fail(405, 'Method not allowed.');
    const status = (await request.json().catch(() => null))?.status;
    if (!(what === 'posts' ? POST_STATUS : ['open', 'closed']).includes(status)) return fail(400, 'Unknown status.');
    const table = what === 'posts' ? 'feedback_posts' : 'support_messages';
    return changed(await env.DB.prepare(`UPDATE ${table} SET status = ? WHERE id = ?`).bind(status, Number(id)).run());
  } catch (error) {
    console.error('admin failed:', error?.message);
    return fail(500, 'That did not work. Try again.');
  }
}

const changed = ({ meta }) => (meta.changes ? json({ ok: true }) : fail(404, 'That no longer exists.'));

async function overview(env) {
  const all = async (sql) => (await env.DB.prepare(sql).bind().all()).results;
  // ponytail: newest 200 of each, waiting ones first; add paging when that is not enough
  const [posts, messages, survey, comments, incidents] = await Promise.all([
    all(`SELECT p.id, p.kind, p.title, p.body, p.status, p.created_at, (SELECT COUNT(*) FROM feedback_votes v WHERE v.post_id = p.id) AS votes
         FROM feedback_posts p ORDER BY p.status = 'pending' DESC, p.id DESC LIMIT 200`),
    all(`SELECT id, email, body, status, created_at FROM support_messages ORDER BY status = 'open' DESC, id DESC LIMIT 200`),
    all(`SELECT page, SUM(answer = 'yes') AS yes, SUM(answer = 'partly') AS partly, SUM(answer = 'no') AS no FROM survey_answers GROUP BY page ORDER BY SUM(answer = 'no') DESC, page`),
    all(`SELECT id, page, answer, comment, created_at FROM survey_answers WHERE comment <> '' ORDER BY id DESC LIMIT 50`),
    all(`SELECT * FROM incidents ORDER BY rowid DESC LIMIT 20`),
  ]);
  return { posts, messages, survey, comments, incidents };
}
