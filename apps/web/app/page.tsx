import { SiteHeader } from './components/site-header';
import { SubscribeForm } from './components/subscribe-form';
import { formatIssueDate, getPublishedIssues } from './lib/publication';

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3001';

export default async function LandingPage() {
  const issues = await getPublishedIssues();
  const lead = issues[0];

  return (
    <main>
      <SiteHeader />

      <section className="border-b border-border">
        <div className="mx-auto grid max-w-[1320px] lg:grid-cols-[1fr_390px]">
          <div className="reveal border-border px-5 py-16 md:px-10 md:py-24 lg:border-r lg:py-32">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
              Independent field notes / Issue 01
            </p>
            <h1 className="mt-8 max-w-5xl font-serif text-[clamp(4rem,10vw,9.5rem)] font-medium leading-[0.82] tracking-[-0.065em]">
              Software for the people building after software.
            </h1>
            <p className="mt-10 max-w-2xl font-serif text-2xl leading-[1.35] text-secondary md:text-3xl">
              RelayPress is a publication about agents—and the first publication operated through an
              API built for them.
            </p>
          </div>
          <aside className="flex flex-col justify-end bg-secondary px-5 py-10 md:px-10 lg:py-14">
            <div className="border-t-2 border-text-primary pt-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                Delivery stack
              </p>
              <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4 text-sm">
                <div>
                  <dt className="text-muted">Editorial state</dt>
                  <dd className="mt-1 font-semibold">RelayPress</dd>
                </div>
                <div>
                  <dt className="text-muted">Delivery</dt>
                  <dd className="mt-1 font-semibold">Resend</dd>
                </div>
                <div>
                  <dt className="text-muted">Membership</dt>
                  <dd className="mt-1 font-semibold">Stripe</dd>
                </div>
                <div>
                  <dt className="text-muted">Authority</dt>
                  <dd className="mt-1 font-semibold">Human</dd>
                </div>
              </dl>
            </div>
            <div className="mt-12">
              <SubscribeForm compact />
            </div>
          </aside>
        </div>
      </section>

      {lead ? (
        <section className="border-b border-border">
          <a
            href={`/issues/${lead.slug}`}
            className="group mx-auto grid max-w-[1320px] lg:grid-cols-[220px_1fr_220px]"
          >
            <div className="border-border px-5 py-8 font-mono text-[11px] uppercase tracking-[0.13em] text-muted md:px-10 lg:border-r">
              Latest edition
              <br />
              {formatIssueDate(lead.publishedAt)}
            </div>
            <div className="px-5 py-10 md:px-10 md:py-14">
              <h2 className="max-w-4xl font-serif text-5xl leading-[0.95] tracking-[-0.045em] transition group-hover:text-accent md:text-7xl">
                {lead.title}
              </h2>
              <p className="mt-5 max-w-2xl text-base leading-7 text-secondary">{lead.subtitle}</p>
            </div>
            <div className="flex items-end justify-between border-border px-5 py-8 font-mono text-[11px] uppercase tracking-[0.12em] md:px-10 lg:border-l">
              <span>Read edition</span>
              <span className="text-2xl transition group-hover:translate-x-2">→</span>
            </div>
          </a>
        </section>
      ) : null}

      <section id="protocol" className="border-b border-border">
        <div className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-28">
          <div className="grid gap-12 lg:grid-cols-[0.7fr_1.3fr]">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                The protocol
              </p>
              <h2 className="mt-5 font-serif text-5xl leading-none tracking-[-0.045em] md:text-6xl">
                Agents draft. Humans authorize. Infrastructure delivers.
              </h2>
            </div>
            <ol className="border-t border-border-strong">
              {[
                [
                  '01',
                  'Research',
                  'Agents attach sources and provenance to structured content blocks.',
                ],
                [
                  '02',
                  'Compose',
                  'Every change becomes a revision; nothing silently mutates a released edition.',
                ],
                [
                  '03',
                  'Approve',
                  'A human records approval for an exact revision before delivery becomes callable.',
                ],
                [
                  '04',
                  'Release',
                  'One immutable release renders to the web and becomes a Resend Broadcast.',
                ],
                ['05', 'Learn', 'Delivery events flow back into the canonical audience record.'],
              ].map(([number, title, copy]) => (
                <li
                  key={number}
                  className="grid gap-3 border-b border-border py-6 sm:grid-cols-[70px_150px_1fr]"
                >
                  <span className="font-mono text-xs text-accent">{number}</span>
                  <span className="font-semibold">{title}</span>
                  <span className="leading-6 text-secondary">{copy}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-[#191815] text-[#f4f0e7]">
        <div className="mx-auto grid max-w-[1320px] lg:grid-cols-[1fr_1fr]">
          <div className="border-white/15 px-5 py-16 md:px-10 md:py-24 lg:border-r">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#f87558]">
              Agent surface
            </p>
            <h2 className="mt-6 font-serif text-5xl leading-[0.95] tracking-[-0.04em] md:text-7xl">
              The newsroom has an API.
            </h2>
            <p className="mt-7 max-w-lg leading-7 text-white/65">
              REST and MCP expose the same bounded operations. Publishing fails unless the current
              revision carries human approval.
            </p>
            <a
              href={appUrl}
              className="mt-9 inline-flex border border-white/35 px-4 py-3 font-mono text-xs uppercase tracking-[0.12em] transition hover:border-[#f87558] hover:text-[#f87558]"
            >
              Open operator workspace
            </a>
          </div>
          <pre className="overflow-x-auto px-5 py-16 font-mono text-[12px] leading-7 text-white/70 md:px-10 md:py-24">
            <code>{`POST /mcp
{
  "method": "tools/call",
  "params": {
    "name": "relaypress_publish_issue",
    "arguments": {
      "issueId": "iss_01",
      "actor": "vincent"
    }
  }
}

→ 409 approval_required
→ 200 release_created`}</code>
          </pre>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 py-20 md:px-10 md:py-28">
        <div className="flex items-end justify-between gap-6 border-b border-border-strong pb-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              Recent editions
            </p>
            <h2 className="mt-4 font-serif text-5xl tracking-[-0.045em]">The archive</h2>
          </div>
          <a
            href="/archive"
            className="font-mono text-[11px] uppercase tracking-[0.12em] hover:text-accent"
          >
            All editions →
          </a>
        </div>
        <div className="divide-y divide-border">
          {issues.slice(0, 3).map((issue, index) => (
            <a
              key={issue.id}
              href={`/issues/${issue.slug}`}
              className="group grid gap-4 py-8 md:grid-cols-[80px_1fr_170px] md:items-baseline"
            >
              <span className="font-mono text-xs text-muted">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="font-serif text-3xl tracking-[-0.03em] transition group-hover:text-accent md:text-4xl">
                {issue.title}
              </span>
              <span className="text-sm text-muted md:text-right">
                {formatIssueDate(issue.publishedAt)}
              </span>
            </a>
          ))}
        </div>
      </section>

      <footer className="border-t border-border bg-secondary">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-5 px-5 py-10 font-mono text-[10px] uppercase tracking-[0.14em] text-muted md:flex-row md:items-center md:justify-between md:px-10">
          <span>RelayPress © {new Date().getFullYear()}</span>
          <span>Canonical state / Portable audience / Human authority</span>
        </div>
      </footer>
    </main>
  );
}
