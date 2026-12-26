import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

// /admin is not named: this file is public, and that page's noindex only works if a crawler may read it.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: 'https://ringosec.com/sitemap.xml' };
}
