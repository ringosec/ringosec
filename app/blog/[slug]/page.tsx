import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CopyCommand } from '@/components/copy-command';
import { Container } from '@/components/ui/container';
import { Prose } from '@/components/ui/prose';
import { readPosts, SITE } from '../posts';

type Props = { params: Promise<{ slug: string }> };

const find = async ({ params }: Props) => {
  const { slug } = await params;
  return readPosts().find((p) => p.slug === slug) ?? notFound();
};

// The static export refuses an empty list, so with no posts it builds one placeholder that renders the 404 page.
export function generateStaticParams() {
  const slugs = readPosts().map(({ slug }) => ({ slug }));
  return slugs.length ? slugs : [{ slug: '_' }];
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug, title, description } = await find(props);
  const url = `${SITE}/blog/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'article', title, description, url, images: ['/og.png'] },
    twitter: { card: 'summary_large_image', title, description, images: ['/og.png'] },
  };
}

export default async function Post(props: Props) {
  const post = await find(props);
  return (
    <Container size="prose" className="py-16" render={<main />}>
      <Prose>
        <a href="/">← ringosec.com</a>
        <h1>{post.title}</h1>
        <p>{post.author} · <time dateTime={post.date}>{post.date}</time></p>
        <div dangerouslySetInnerHTML={{ __html: post.html }} />
      </Prose>
      <div className="mt-10"><CopyCommand command="- uses: ringosec/scan@v1" /></div>
    </Container>
  );
}
