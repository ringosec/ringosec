import type { MetadataRoute } from 'next';
import { articles } from '@/content/help';

export const dynamic = 'force-static';

// A new public page goes here; scripts/search-pages.test.mjs fails until it does.
const PAGES = ['', '/changelog', '/feedback', '/help', '/roadmap', '/status', '/support'];

export default function sitemap(): MetadataRoute.Sitemap {
  return [...PAGES, ...articles.map((a) => `/help/${a.slug}`)].map((path) => ({ url: `https://ringosec.com${path}` }));
}
