'use client';

import { Card, CardContent } from '@shipshitdev/ui';
import { useQuery } from '@tanstack/react-query';
import { type Delivery, type OperatorIssue, operatorApi, relativeTime } from '../lib/operator-api';

type OperationalEvent = {
  id: string;
  timestamp: string | null;
  kind: 'delivery' | 'issue';
  operation: string;
  target: string;
  detail: string;
};

export default function ActivityPage() {
  const issues = useQuery({
    queryKey: ['issues'],
    queryFn: () => operatorApi<OperatorIssue[]>('/v1/issues'),
  });
  const deliveries = useQuery({
    queryKey: ['deliveries'],
    queryFn: () => operatorApi<Delivery[]>('/v1/deliveries'),
  });
  const events: OperationalEvent[] = [
    ...(deliveries.data ?? []).map((delivery) => ({
      id: delivery.id,
      timestamp: delivery.sentAt ?? delivery.scheduledAt ?? null,
      kind: 'delivery' as const,
      operation: `Delivery ${delivery.status.toLowerCase()}`,
      target: delivery.issue,
      detail: `${delivery.delivered.toLocaleString()} delivered · ${delivery.bounced.toLocaleString()} bounced`,
    })),
    ...(issues.data ?? []).map((issue) => ({
      id: issue.id,
      timestamp: issue.updatedAt,
      kind: 'issue' as const,
      operation: `Issue ${issue.status.toLowerCase().replace('_', ' ')}`,
      target: issue.title,
      detail: `Revision ${issue.version} · ${issue.sourceCount} sources`,
    })),
  ].sort(
    (left, right) =>
      new Date(right.timestamp ?? 0).getTime() - new Date(left.timestamp ?? 0).getTime(),
  );
  const error = issues.error ?? deliveries.error;
  const loading = issues.isLoading || deliveries.isLoading;

  return (
    <>
      <header className="flex min-h-[84px] items-center justify-between border-b border-border px-5 sm:px-8">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
            Operations
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-[-0.035em]">Activity</h1>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
          Canonical state
        </span>
      </header>
      <div className="flex-1 overflow-y-auto p-4 sm:p-7 xl:p-10">
        <div className="mx-auto max-w-[1400px]">
          <div className="mb-5 border-l-2 border-accent bg-secondary px-5 py-4">
            <p className="text-sm font-semibold">No synthetic audit events</p>
            <p className="mt-1 text-xs leading-5 text-secondary">
              This feed is derived from real issue revisions and delivery records. Actor-level audit
              events will appear only when the API persists them.
            </p>
          </div>
          {error ? (
            <div className="border border-danger/20 bg-danger/5 p-6 text-sm text-danger">
              {error instanceof Error ? error.message : 'Could not load operational activity'}
            </div>
          ) : (
            <Card className="border-border bg-elevated shadow-none">
              <CardContent className="p-0">
                <div className="hidden grid-cols-[150px_120px_minmax(0,1fr)_240px] border-b border-border px-6 py-3 font-mono text-[9px] uppercase tracking-[0.13em] text-muted md:grid">
                  <span>When</span>
                  <span>Record</span>
                  <span>Operation</span>
                  <span>Detail</span>
                </div>
                <div className="divide-y divide-border">
                  {loading ? (
                    <div className="px-6 py-20 text-center text-sm text-muted">
                      Loading production activity…
                    </div>
                  ) : (
                    events.map((event) => (
                      <article
                        key={`${event.kind}:${event.id}`}
                        className="grid gap-2 px-6 py-5 text-sm md:grid-cols-[150px_120px_minmax(0,1fr)_240px] md:items-center md:gap-0"
                      >
                        <span className="font-mono text-[10px] text-muted">
                          {relativeTime(event.timestamp)}
                        </span>
                        <span
                          className={[
                            'font-mono text-[10px] uppercase tracking-[0.1em]',
                            event.kind === 'delivery' ? 'text-success' : 'text-accent',
                          ].join(' ')}
                        >
                          {event.kind}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold">{event.operation}</p>
                          <p className="mt-1 truncate text-xs text-muted">{event.target}</p>
                        </div>
                        <span className="text-xs text-secondary">{event.detail}</span>
                      </article>
                    ))
                  )}
                  {!loading && events.length === 0 ? (
                    <div className="px-6 py-20 text-center">
                      <p className="text-sm font-semibold">No operational records yet</p>
                      <p className="mt-2 text-xs text-muted">
                        Issue and delivery changes will appear here.
                      </p>
                    </div>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
