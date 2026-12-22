'use client';
import { useState } from 'react';
import { Search } from 'lucide-react';
import type { Article } from '@/content/help';

type Entry = Omit<Article, 'body'>;

/** Category cards, narrowed as you type. Every word typed must match somewhere in the article's entry. */
export function HelpSearch({ articles, categories }: { articles: Entry[]; categories: { name: string; description: string }[] }) {
  const [query, setQuery] = useState('');
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  // ponytail: matches title, summary and keywords; index the bodies when there are too many articles to tag by hand.
  const hits = articles.filter((a) => {
    const text = `${a.title} ${a.summary} ${a.keywords} ${a.category}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
  return (
    <>
      <label className="relative mt-8 block max-w-2xl">
        <span className="sr-only">Search help</span>
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-coat" aria-hidden />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search, for example: private repo"
          className="h-13 w-full rounded-xl border border-white/15 bg-white/[0.04] pr-4 pl-12 text-base placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-text" />
      </label>
      <p role="status" className={words.length ? 'mt-4 text-sm text-muted-foreground' : 'sr-only'}>
        {words.length ? (hits.length ? `${hits.length} of ${articles.length} articles` : <>Nothing matches. <a href="/feedback" className="text-brand-text underline">Ask us</a>.</>) : ''}
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {categories.map((c) => {
          const list = hits.filter((a) => a.category === c.name);
          if (!list.length) return null;
          return (
            <section key={c.name} className="rounded-xl border border-white/10 bg-card p-5">
              <h2 className="font-heading text-lg font-semibold">{c.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
              <ul className="mt-4 divide-y divide-white/10 border-t border-white/10">
                {list.map((a) => (
                  <li key={a.slug}>
                    <a href={`/help/${a.slug}`} className="group block py-3">
                      <span className="font-medium group-hover:text-brand-text">{a.title}</span>
                      <span className="block text-sm text-muted-foreground">{a.summary}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
