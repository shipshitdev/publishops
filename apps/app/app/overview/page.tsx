import { Card, CardContent } from '@shipshitdev/ui';
import { StatusBadge } from '../components/status-badge';
import { activity, operatorIssues } from '../lib/operator-data';

const metrics = [
  { label: 'Active subscribers', value: '2,847', change: '+6.2% this month' },
  { label: 'Paid members', value: '312', change: '10.9% conversion' },
  { label: 'Pending approvals', value: '01', change: 'Oldest: 8 minutes' },
  { label: 'Last delivery', value: '98.7%', change: '2,811 delivered' },
] as const;

export default function OverviewPage() {
  return (
    <>
      <header className="flex min-h-16 items-center justify-between border-b border-border px-6">
        <div>
          <h1 className="text-sm font-semibold">Publication overview</h1>
          <p className="mt-0.5 text-[11px] text-muted">
            Canonical state across editorial, audience, billing, and delivery.
          </p>
        </div>
        <span className="border border-success/25 bg-success/5 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-success">
          Demo mode
        </span>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-6xl space-y-6">
          <section
            className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
            aria-label="Publication metrics"
          >
            {metrics.map((metric) => (
              <Card key={metric.label} className="border-border bg-elevated shadow-none">
                <CardContent className="p-5">
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
                    {metric.label}
                  </p>
                  <p className="mt-3 text-3xl font-semibold tracking-[-0.045em]">{metric.value}</p>
                  <p className="mt-2 text-[10px] text-secondary">{metric.change}</p>
                </CardContent>
              </Card>
            ))}
          </section>

          <section className="grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
            <Card className="border-border bg-elevated shadow-none">
              <CardContent className="p-0">
                <div className="flex items-center justify-between border-b border-border px-5 py-4">
                  <div>
                    <h2 className="text-xs font-semibold">Editorial pipeline</h2>
                    <p className="mt-0.5 text-[10px] text-muted">
                      Every state transition is API-addressable and audited.
                    </p>
                  </div>
                  <a
                    href="/search"
                    className="font-mono text-[9px] uppercase tracking-[0.12em] text-agent"
                  >
                    View all →
                  </a>
                </div>
                <div className="divide-y divide-border">
                  {operatorIssues.map((issue) => (
                    <div
                      key={issue.id}
                      className="grid gap-3 px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-center"
                    >
                      <div>
                        <p className="text-[12px] font-semibold">{issue.title}</p>
                        <p className="mt-1 text-[10px] text-muted">
                          v{issue.version} · {issue.sources} sources · {issue.updated}
                        </p>
                      </div>
                      <StatusBadge status={issue.status} />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="border-border bg-elevated shadow-none">
              <CardContent className="p-0">
                <div className="border-b border-border px-5 py-4">
                  <h2 className="text-xs font-semibold">Authority boundary</h2>
                  <p className="mt-0.5 text-[10px] text-muted">
                    The rule that agents cannot cross.
                  </p>
                </div>
                <div className="p-5">
                  <div className="border-l-2 border-accent bg-secondary p-4">
                    <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-accent">
                      Policy / broadcast.publish
                    </p>
                    <p className="mt-3 text-[12px] font-semibold leading-5">
                      Current revision must have an APPROVED decision recorded by a human actor.
                    </p>
                  </div>
                  <dl className="mt-5 space-y-3 text-[10px]">
                    <div className="flex justify-between">
                      <dt className="text-muted">Drafting</dt>
                      <dd>Agent allowed</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted">Source attachment</dt>
                      <dd>Agent allowed</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted">Approval</dt>
                      <dd className="text-warning">Human only</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-muted">Delivery</dt>
                      <dd>After approval</dd>
                    </div>
                  </dl>
                </div>
              </CardContent>
            </Card>
          </section>

          <Card className="border-border bg-elevated shadow-none">
            <CardContent className="p-0">
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-xs font-semibold">Live audit trail</h2>
              </div>
              <div className="grid divide-y divide-border lg:grid-cols-5 lg:divide-x lg:divide-y-0">
                {activity.map((event) => (
                  <div key={`${event.actor}-${event.time}`} className="p-4">
                    <p className="font-mono text-[9px] text-agent">{event.actor}</p>
                    <p className="mt-2 text-[10px] leading-5">{event.action}</p>
                    <p className="mt-1 truncate text-[9px] text-muted">{event.target}</p>
                    <p className="mt-3 font-mono text-[8px] uppercase text-muted">{event.time}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
