import { feed, readPosts } from '../posts';

export const dynamic = 'force-static';

export const GET = () => new Response(feed(readPosts()), { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
