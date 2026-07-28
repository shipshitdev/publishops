import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SiteHeader } from '../../components/site-header';
import { SubscribeForm } from '../../components/subscribe-form';
import { formatIssueDate, getPublishedIssue } from '../../lib/publication';

type IssuePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: IssuePageProps): Promise<Metadata> {
  const { slug } = await params;
  const issue = await getPublishedIssue(slug);
  const description = issue?.previewText ?? issue?.subtitle ?? undefined;

  return issue
    ? {
        title: issue.title,
        description,
        alternates: { canonical: `/issues/${issue.slug}` },
        openGraph: {
          title: issue.title,
          description,
          type: 'article',
          url: `/issues/${issue.slug}`,
          publishedTime: issue.publishedAt ?? undefined,
        },
        twitter: {
          card: 'summary_large_image',
          title: issue.title,
          description,
        },
      }
    : { title: 'Edition not found' };
}

export default async function IssuePage({ params }: IssuePageProps) {
  const { slug } = await params;
  const issue = await getPublishedIssue(slug);
  if (!issue) notFound();

  return (
    <main>
      <SiteHeader />
      <article>
        <header className="border-b border-border">
          <div className="mx-auto grid max-w-[1320px] lg:grid-cols-[180px_1fr]">
            <div className="border-border px-5 py-10 font-mono text-[10px] uppercase leading-6 tracking-[0.14em] text-muted md:px-10 lg:border-r lg:py-16">
              Edition
              <br />
              {formatIssueDate(issue.publishedAt)}
            </div>
            <div className="px-5 py-14 md:px-10 md:py-20">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                PublishOps / Field note
              </p>
              <h1 className="mt-8 max-w-5xl font-serif text-[clamp(4rem,9vw,8.5rem)] font-medium leading-[0.85] tracking-[-0.06em]">
                {issue.title}
              </h1>
              <p className="mt-9 max-w-3xl font-serif text-2xl leading-9 text-secondary md:text-3xl">
                {issue.subtitle}
              </p>
            </div>
          </div>
        </header>

        <div className="mx-auto grid max-w-[1320px] lg:grid-cols-[180px_minmax(0,720px)_1fr]">
          <aside className="hidden border-r border-border px-8 py-16 font-mono text-[10px] uppercase leading-6 tracking-[0.12em] text-muted lg:block">
            Subject
            <br />
            <span className="normal-case tracking-normal text-secondary">{issue.subject}</span>
          </aside>
          <div className="px-5 py-14 md:px-10 md:py-20">
            {issue.blocks.map((block) => {
              const blockKey = `${block.type}-${JSON.stringify(block)}`;
              if (block.type === 'heading') {
                return (
                  <h2
                    key={blockKey}
                    className="mt-14 mb-5 font-serif text-4xl leading-tight tracking-[-0.035em]"
                  >
                    {block.text}
                  </h2>
                );
              }
              if (block.type === 'paragraph') {
                return (
                  <p
                    key={blockKey}
                    className="mb-7 font-serif text-[1.35rem] leading-[1.65] text-secondary"
                  >
                    {block.text}
                  </p>
                );
              }
              if (block.type === 'quote') {
                return (
                  <blockquote
                    key={blockKey}
                    className="my-12 border-y border-border-strong py-9 font-serif text-4xl leading-tight tracking-[-0.03em]"
                  >
                    “{block.text}”
                    {block.attribution ? (
                      <footer className="mt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                        — {block.attribution}
                      </footer>
                    ) : null}
                  </blockquote>
                );
              }
              if (block.type === 'link') {
                return (
                  <a
                    key={blockKey}
                    href={block.url}
                    className="mb-7 block border-l-2 border-accent pl-5 text-accent hover:underline"
                  >
                    <strong>{block.title}</strong>
                    {block.summary ? (
                      <span className="mt-1 block text-secondary">{block.summary}</span>
                    ) : null}
                  </a>
                );
              }
              if (block.type === 'divider')
                return <hr key={blockKey} className="my-12 border-border" />;
              return (
                <aside key={blockKey} className="my-12 bg-secondary p-7">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
                    Member-supported
                  </p>
                  <h3 className="mt-4 font-serif text-3xl tracking-[-0.03em]">
                    Keep independent field notes independent.
                  </h3>
                  <p className="mt-3 leading-7 text-secondary">
                    Members fund the research and get operator notes, source packs, and early
                    access.
                  </p>
                  <div className="mt-6">
                    <a
                      href="/subscribe"
                      className="inline-flex bg-accent px-4 py-3 font-mono text-[11px] uppercase tracking-[0.12em] text-white"
                    >
                      Join the member edition
                    </a>
                  </div>
                </aside>
              );
            })}
          </div>
          <aside className="border-border bg-secondary px-5 py-12 md:px-10 lg:border-l lg:py-20">
            <div className="sticky top-8">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
                Get the next edition
              </p>
              <p className="mt-4 font-serif text-2xl leading-8">
                One sharp field note. No feed to manage.
              </p>
              <div className="mt-6">
                <SubscribeForm />
              </div>
            </div>
          </aside>
        </div>
      </article>
    </main>
  );
}
