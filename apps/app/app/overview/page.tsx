'use client';

import { Card, CardContent } from '@shipshitdev/ui';
import { useQuery } from '@tanstack/react-query';
import { StatusBadge } from '../components/status-badge';
import {
  type Delivery,
  deliveryRate,
  type Health,
  type Overview,
  operatorApi,
  relativeTime,
} from '../lib/operator-api';

function LoadingCard() {
  return <div className="h-[154px] animate-pulse border border-border bg-elevated" />;
}

function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="flex min-h-[360px] flex-col items-center justify-center border border-danger/20 bg-danger/5 px-6 text-center">
      <p className="text-base font-semibold">Production state could not be loaded</p>
      <p className="mt-2 max-w-lg text-sm leading-6 text-secondary">{message}</p>
      <button
        type="button"
        onClick={retry}
        className="mt-5 border border-border-strong bg-elevated px-4 py-2 text-sm font-semibold hover:border-accent hover:text-accent"
      >
        Retry connection
      </button>
    </div>
  );
}

export default function OverviewPage() {
  const overview = useQuery({
    queryKey: ['overview'],
    queryFn: () => operatorApi<Overview>('/v1/overview'),
  });
  const deliveries = useQuery({
    queryKey: ['deliveries'],
    queryFn: () => operatorApi<Delivery[]>('/v1/deliveries'),
  });
  const health = useQuery({
    queryKey: ['health'],
    queryFn: () => operatorApi<Health>('/health'),
  });

  const latestDelivery = deliveries.data?.[0];
  const metrics = overview.data
    ? [
        {
          label: 'Active subscribers',
          value: overview.data.subscribers.toLocaleString(),
          detail: 'Consented audience',
        },
        {
          label: 'Paid members',
          value: overview.data.paidSubscribers.toLocaleString(),
          detail:
            overview.data.subscribers > 0
              ? `${((overview.data.paidSubscribers / overview.data.subscribers) * 100).toFixed(1)}% conversion · ${overview.data.complimentarySubscribers} gifted`
              : 'No paid members yet',
        },
        {
          label: 'Pending approvals',
          value: overview.data.pendingApprovals.toLocaleString(),
          detail:
            overview.data.pendingApprovals === 1
              ? 'One decision needs you'
              : `${overview.data.pendingApprovals} decisions need you`,
        },
        {
          label: 'Latest delivery',
          value: deliveryRate(latestDelivery),
          detail: latestDelivery
            ? `${latestDelivery.delivered.toLocaleString()} of ${latestDelivery.recipients.toLocaleString()} delivered`
            : 'No broadcast released yet',
        },
      ]
    : [];

  const error = overview.error ?? deliveries.error ?? health.error;

  return (
    <>
      <header className="flex min-h-[84px] items-center justify-between border-b border-border px-5 sm:px-8">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
            Control plane
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-[-0.035em]">Publication overview</h1>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={[
              'h-2 w-2 rounded-full',
              health.data?.status === 'ok' ? 'bg-success' : 'bg-warning',
            ].join(' ')}
          />
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-secondary">
            {health.isLoading
              ? 'Connecting'
              : health.data?.mode === 'production'
                ? 'Live'
                : 'Offline'}
          </span>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 sm:p-7 xl:p-10">
        <div className="mx-auto max-w-[1600px] space-y-6">
          {error ? (
            <ErrorState
              message={error instanceof Error ? error.message : 'Unknown API error'}
              retry={() => {
                void overview.refetch();
                void deliveries.refetch();
                void health.refetch();
              }}
            />
          ) : (
            <>
              <section
                className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4"
                aria-label="Publication metrics"
              >
                {overview.isLoading
                  ? ['subscribers', 'members', 'approvals', 'delivery'].map((key) => (
                      <LoadingCard key={key} />
                    ))
                  : metrics.map((metric) => (
                      <Card
                        key={metric.label}
                        className="min-h-[154px] border-border bg-elevated shadow-none"
                      >
                        <CardContent className="flex h-full flex-col p-6">
                          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                            {metric.label}
                          </p>
                          <p className="mt-5 text-[2.5rem] font-semibold leading-none tracking-[-0.055em]">
                            {metric.value}
                          </p>
                          <p className="mt-auto pt-4 text-xs text-secondary">{metric.detail}</p>
                        </CardContent>
                      </Card>
                    ))}
              </section>

              <section className="grid gap-5 2xl:grid-cols-[minmax(0,1.6fr)_minmax(340px,0.7fr)]">
                <Card className="border-border bg-elevated shadow-none">
                  <CardContent className="p-0">
                    <div className="flex min-h-[74px] items-center justify-between border-b border-border px-6">
                      <div>
                        <h2 className="text-sm font-semibold">Editorial pipeline</h2>
                        <p className="mt-1 text-xs text-muted">
                          Real revisions and approval state from Postgres.
                        </p>
                      </div>
                      <a
                        href="/search"
                        className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent"
                      >
                        All issues →
                      </a>
                    </div>
                    <div className="divide-y divide-border">
                      {overview.data?.latestIssues.length ? (
                        overview.data.latestIssues.map((issue) => (
                          <article
                            key={issue.id}
                            className="grid gap-4 px-6 py-5 sm:grid-cols-[1fr_auto] sm:items-center"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">{issue.title}</p>
                              <p className="mt-1 text-xs text-muted">
                                Revision {issue.version} · {issue.sourceCount} sources ·{' '}
                                {relativeTime(issue.updatedAt)}
                              </p>
                            </div>
                            <StatusBadge status={issue.status} />
                          </article>
                        ))
                      ) : (
                        <div className="px-6 py-16 text-center">
                          <p className="text-sm font-semibold">No issues yet</p>
                          <p className="mt-2 text-xs text-muted">
                            Create the first draft from the operator or agent API.
                          </p>
                          <a
                            href="/new-task"
                            className="mt-5 inline-flex bg-accent px-4 py-2.5 text-xs font-semibold text-accent-foreground"
                          >
                            Create first issue
                          </a>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-border bg-elevated shadow-none">
                  <CardContent className="p-0">
                    <div className="min-h-[74px] border-b border-border px-6 py-4">
                      <h2 className="text-sm font-semibold">Production services</h2>
                      <p className="mt-1 text-xs text-muted">
                        Live provider readiness from the API.
                      </p>
                    </div>
                    <div className="divide-y divide-border px-6">
                      {[
                        ['Postgres', health.data?.providers.postgres],
                        ['Resend', health.data?.providers.resend],
                        ['Stripe', health.data?.providers.stripe],
                        ['Custom domains', health.data?.providers.vercelDomains],
                      ].map(([label, enabled]) => (
                        <div key={String(label)} className="flex items-center justify-between py-4">
                          <span className="text-sm">{label}</span>
                          <span
                            className={[
                              'font-mono text-[10px] uppercase tracking-[0.1em]',
                              enabled ? 'text-success' : 'text-warning',
                            ].join(' ')}
                          >
                            {enabled ? 'Connected' : 'Not configured'}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="border-t border-border bg-secondary p-6">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                        Authority boundary
                      </p>
                      <p className="mt-3 text-sm font-semibold leading-6">
                        Agents may prepare a release. Only a human can approve its exact revision.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </section>

              <Card className="border-border bg-elevated shadow-none">
                <CardContent className="p-0">
                  <div className="flex min-h-[70px] items-center justify-between border-b border-border px-6">
                    <div>
                      <h2 className="text-sm font-semibold">Latest delivery</h2>
                      <p className="mt-1 text-xs text-muted">
                        Canonical release state from Resend.
                      </p>
                    </div>
                    <a
                      href="/activities"
                      className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent"
                    >
                      Delivery log →
                    </a>
                  </div>
                  {latestDelivery ? (
                    <div className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-5">
                      {[
                        ['Issue', latestDelivery.issue],
                        ['Status', latestDelivery.status],
                        ['Recipients', latestDelivery.recipients.toLocaleString()],
                        ['Delivered', latestDelivery.delivered.toLocaleString()],
                        ['Sent', relativeTime(latestDelivery.sentAt)],
                      ].map(([label, value]) => (
                        <div key={label} className="bg-elevated p-5">
                          <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                            {label}
                          </p>
                          <p className="mt-2 truncate text-sm font-semibold">{value}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="px-6 py-10 text-sm text-muted">
                      No delivery exists yet. Publishing an approved issue will create the first
                      release record.
                    </p>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </>
  );
}
