'use client';

import { Button, Card, CardContent } from '@shipshitdev/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StatusBadge } from '../components/status-badge';
import { type OperatorIssue, operatorApi, relativeTime } from '../lib/operator-api';

export default function ApprovalsPage() {
  const queryClient = useQueryClient();
  const issuesQuery = useQuery({
    queryKey: ['issues'],
    queryFn: () => operatorApi<OperatorIssue[]>('/v1/issues'),
  });
  const pending = (issuesQuery.data ?? []).filter(
    (issue) => issue.status === 'IN_REVIEW' && issue.approvalStatus === 'PENDING',
  );
  const approval = useMutation({
    mutationFn: (issue: OperatorIssue) =>
      operatorApi<OperatorIssue>(`/v1/issues/${issue.id}/approve`, {
        method: 'POST',
        body: JSON.stringify({ actor: 'operator' }),
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['issues'] }),
        queryClient.invalidateQueries({ queryKey: ['overview'] }),
      ]);
    },
  });

  return (
    <>
      <header className="flex min-h-[84px] items-center justify-between border-b border-border px-5 sm:px-8">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">Authority</p>
          <h1 className="mt-1 text-xl font-semibold tracking-[-0.035em]">Approval inbox</h1>
        </div>
        <span
          className={[
            'border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em]',
            pending.length
              ? 'border-warning/30 bg-warning/5 text-warning'
              : 'border-success/25 bg-success/5 text-success',
          ].join(' ')}
        >
          {issuesQuery.isLoading ? 'Loading' : `${pending.length} waiting`}
        </span>
      </header>
      <div className="flex-1 overflow-y-auto p-4 sm:p-7 xl:p-10">
        <div className="mx-auto max-w-[1300px] space-y-5">
          {issuesQuery.error ? (
            <div className="border border-danger/20 bg-danger/5 p-6 text-sm text-danger">
              {issuesQuery.error instanceof Error
                ? issuesQuery.error.message
                : 'Could not load approval state'}
            </div>
          ) : issuesQuery.isLoading ? (
            <div className="border border-border bg-elevated py-24 text-center text-sm text-muted">
              Loading approval queue…
            </div>
          ) : pending.length ? (
            pending.map((issue) => (
              <Card key={issue.id} className="border-warning/25 bg-elevated shadow-none">
                <CardContent className="p-0">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                    <div className="flex items-center gap-3">
                      <StatusBadge status="IN_REVIEW" />
                      <span className="font-mono text-[10px] text-muted">
                        requested {relativeTime(issue.updatedAt)}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-accent">
                      revision:{issue.version}
                    </span>
                  </div>
                  <div className="grid gap-0 xl:grid-cols-[minmax(0,1fr)_360px]">
                    <div className="p-6 sm:p-8">
                      <h2 className="text-2xl font-semibold tracking-[-0.04em]">{issue.title}</h2>
                      <p className="mt-3 max-w-3xl text-sm leading-7 text-secondary">
                        {issue.subtitle || issue.previewText || 'No editorial summary supplied.'}
                      </p>
                      <dl className="mt-8 grid gap-px bg-border sm:grid-cols-3">
                        {[
                          ['Revision', `v${issue.version}`],
                          ['Sources', issue.sourceCount.toLocaleString()],
                          ['Subject', issue.subject],
                        ].map(([label, value]) => (
                          <div key={label} className="min-w-0 bg-secondary p-4">
                            <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                              {label}
                            </dt>
                            <dd className="mt-2 truncate text-sm font-semibold">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                    <aside className="border-t border-border bg-secondary p-6 sm:p-8 xl:border-t-0 xl:border-l">
                      <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-muted">
                        Approval commits
                      </p>
                      <ul className="mt-5 space-y-3 text-sm leading-6 text-secondary">
                        <li>✓ Binds your identity to revision v{issue.version}</li>
                        <li>✓ Records the decision and timestamp</li>
                        <li>✓ Unlocks schedule and publish operations</li>
                        <li>× Does not send automatically</li>
                      </ul>
                      <Button
                        onClick={() => approval.mutate(issue)}
                        disabled={approval.isPending}
                        className="mt-8 h-11 w-full"
                      >
                        {approval.isPending ? 'Recording decision…' : 'Approve exact revision'}
                      </Button>
                      {approval.error ? (
                        <p role="alert" className="mt-3 text-xs leading-5 text-danger">
                          {approval.error.message}
                        </p>
                      ) : null}
                    </aside>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="border border-dashed border-border-strong bg-elevated py-28 text-center">
              <p className="text-lg font-semibold">Approval queue clear</p>
              <p className="mt-2 text-sm text-muted">No agent is waiting on human authority.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
