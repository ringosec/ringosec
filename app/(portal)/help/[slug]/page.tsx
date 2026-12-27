import type { Metadata } from 'next';
import { Survey } from '@ringosec/desk/survey';
import { Container } from '@/components/ui/container';
import { Prose } from '@/components/ui/prose';
import { articles, categories } from '@/content/help';

type Props = { params: Promise<{ slug: string }> };
const find = async ({ params }: Props) => {
  const { slug } = await params;
  return articles.find((a) => a.slug === slug)!; // dynamicParams is off, so only listed slugs reach here
};

export const dynamicParams = false;
export const generateStaticParams = () => articles.map(({ slug }) => ({ slug }));
export async function generateMetadata(props: Props): Promise<Metadata> {
  const a = await find(props);
  return { title: `${a.title} · Ringo Security`, description: a.summary };
}

export default async function HelpArticle(props: Props) {
  const article = await find(props);
  return (
    <Container size="content" className="grid gap-10 py-12 md:grid-cols-[14rem_minmax(0,1fr)] md:py-16">
      <main id="main" className="min-w-0 md:order-2">
        <p className="mb-4 text-sm text-muted-foreground"><a href="/help" className="hover:text-foreground">Help</a> / {article.category}</p>
        <Prose>
          <h1>{article.title}</h1>
          {article.body}
        </Prose>
        <Survey page={`/help/${article.slug}`} />
        <p className="mt-6 text-sm text-muted-foreground">Something missing or wrong? <a href="/feedback" className="text-brand-text underline">Tell us</a>.</p>
      </main>
      <nav aria-label="Help articles" className="space-y-6 text-sm md:order-1">
        {categories.map((c) => (
          <div key={c.name}>
            <p className="font-medium">{c.name}</p>
            <ul className="mt-2">
              {articles.filter((a) => a.category === c.name).map((a) => (
                <li key={a.slug}>
                  <a href={`/help/${a.slug}`} aria-current={a === article ? 'page' : undefined} className={`block border-l py-1.5 pl-3 hover:text-foreground ${a === article ? 'border-brand-text text-foreground' : 'border-white/10 text-muted-foreground'}`}>{a.title}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </Container>
  );
}
