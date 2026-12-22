// Posts are content/blog/*.md. scripts/check-claims.mjs holds their front matter; this only reads it.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { marked } from 'marked';

export const SITE = 'https://ringosec.com';

export function readPosts(dir = resolve('content/blog')) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const [, head = '', body = ''] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(readFileSync(join(dir, f), 'utf8')) ?? [];
      const field = (name: string) => new RegExp(`^${name}:[ \\t]*(\\S.*)$`, 'm').exec(head)?.[1].trim() ?? '';
      return {
        slug: f.slice(0, -3),
        title: field('title'),
        description: field('description'),
        date: field('date'),
        author: field('author'),
        html: marked.parse(body, { async: false }),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function feed(posts: ReturnType<typeof readPosts>) {
  const items = posts.map(
    (p) =>
      `<item><title>${xml(p.title)}</title><link>${SITE}/blog/${p.slug}</link><guid>${SITE}/blog/${p.slug}</guid>` +
      `<description>${xml(p.description)}</description><pubDate>${new Date(p.date).toUTCString()}</pubDate></item>`,
  );
  return (
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Ringo Security</title>` +
    `<link>${SITE}</link><description>Posts from Ringo Security</description>${items.join('')}</channel></rss>`
  );
}
