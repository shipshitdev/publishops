import type { Metadata } from 'next';
import { SiteHeader } from '../components/site-header';
import { formatIssueDate, getPublishedIssues } from '../lib/publication';

export const metadata: Metadata = {
  title: 'Archive',
  description: 'Every published PublishOps edition.',
};

export default async function ArchivePage() {
  const issues = await getPublishedIssues();
  return (
    <main>
      <SiteHeader />
      <div className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-24">
        <header className="grid gap-8 border-b-2 border-text-primary pb-12 lg:grid-cols-[1fr_420px] lg:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              Complete record
            </p>
            <h1 className="mt-6 font-serif text-7xl tracking-[-0.06em] md:text-9xl">Archive</h1>
          </div>
          <p className="font-serif text-2xl leading-9 text-secondary">
            Field notes on agent-operated companies, publication infrastructure, and the systems
            that make autonomous work trustworthy.
          </p>
        </header>
        <div className="divide-y divide-border">
          {issues.map((issue, index) => (
            <article key={issue.id} className="grid gap-5 py-10 md:grid-cols-[80px_1fr_180px]">
              <span className="font-mono text-xs text-accent">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div>
                <a
                  href={`/issues/${issue.slug}`}
                  className="font-serif text-4xl tracking-[-0.035em] hover:text-accent md:text-5xl"
                >
                  {issue.title}
                </a>
                <p className="mt-3 max-w-2xl leading-7 text-secondary">{issue.subtitle}</p>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted md:text-right">
                {formatIssueDate(issue.publishedAt)}
              </span>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
