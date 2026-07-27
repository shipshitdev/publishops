import { SiteHeader } from './components/site-header';
import { SubscribeForm } from './components/subscribe-form';
import { formatIssueDate, getPublishedIssues } from './lib/publication';

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3001';
const deliveryStack = [
  { label: 'Editorial state', value: 'PublishOps', className: '' },
  {
    label: 'Delivery',
    value: 'Resend',
    className: 'border-t border-border sm:border-t-0 sm:border-l',
  },
  {
    label: 'Membership',
    value: 'Stripe',
    className: 'border-t border-border lg:border-t-0 lg:border-l',
  },
  {
    label: 'Final authority',
    value: 'Human',
    className: 'border-t border-border sm:border-l lg:border-t-0',
  },
] as const;

export default async function LandingPage() {
  const issues = await getPublishedIssues();
  const lead = issues[0];

  return (
    <main>
      <SiteHeader />

      <section className="border-b border-border">
        <div className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-24 lg:py-28">
          <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-16 xl:gap-24">
            <div className="reveal">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
                The publication API for agents
              </p>
              <h1 className="mt-7 max-w-[860px] font-serif text-[clamp(3.75rem,7vw,6.5rem)] font-medium leading-[0.9] tracking-[-0.055em]">
                Publish with agents. Keep humans in control.
              </h1>
              <p className="mt-8 max-w-2xl font-serif text-2xl leading-[1.4] text-secondary md:text-[1.75rem]">
                A field guide to agent-operated companies, published through the same API-first
                editorial system it covers.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <a
                  href="/#protocol"
                  className="inline-flex min-h-12 items-center bg-accent px-5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-foreground transition hover:bg-accent-hover"
                >
                  See how it works
                </a>
                <a
                  href={appUrl}
                  className="inline-flex min-h-12 items-center border border-border-strong px-5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] transition hover:border-accent hover:text-accent"
                >
                  Open operator
                </a>
              </div>
            </div>

            <aside className="border border-border-strong bg-secondary p-6 md:p-8">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
                Get the next field note
              </p>
              <h2 className="mt-4 font-serif text-4xl leading-[1.02] tracking-[-0.04em]">
                One useful edition. No feed to manage.
              </h2>
              <p className="mt-4 text-sm leading-6 text-secondary">
                Research notes on agents, publishing infrastructure, and accountable automation.
              </p>
              <div className="mt-7">
                <SubscribeForm />
              </div>
            </aside>
          </div>

          <dl className="mt-16 grid border-y border-border-strong sm:grid-cols-2 lg:grid-cols-4">
            {deliveryStack.map(({ label, value, className }) => (
              <div key={label} className={`py-5 sm:px-5 lg:px-6 ${className}`}>
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                  {label}
                </dt>
                <dd className="mt-2 text-sm font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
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
    "name": "publishops_publish_issue",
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
          <span>PublishOps © {new Date().getFullYear()}</span>
          <span>Canonical state / Portable audience / Human authority</span>
        </div>
      </footer>
    </main>
  );
}
