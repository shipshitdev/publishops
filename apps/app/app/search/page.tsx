'use client';

import { Card, CardContent, Input } from '@shipshitdev/ui';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { StatusBadge } from '../components/status-badge';
import { type OperatorIssue, operatorApi, relativeTime } from '../lib/operator-api';

export default function IssuesPage() {
  const [query, setQuery] = useState('');
  const issuesQuery = useQuery({
    queryKey: ['issues'],
    queryFn: () => operatorApi<OperatorIssue[]>('/v1/issues'),
  });
  const issues = useMemo(
    () =>
      (issuesQuery.data ?? []).filter((issue) =>
        `${issue.title} ${issue.subtitle ?? ''} ${issue.subject} ${issue.slug}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [issuesQuery.data, query],
  );

  return (
    <>
      <header className="flex min-h-[84px] items-center justify-between border-b border-border px-5 sm:px-8">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">Editorial</p>
          <h1 className="mt-1 text-xl font-semibold tracking-[-0.035em]">Issues</h1>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
          {issuesQuery.isLoading ? 'Loading' : `${issues.length} records`}
        </span>
      </header>
      <div className="flex-1 overflow-y-auto p-4 sm:p-7 xl:p-10">
        <div className="mx-auto max-w-[1400px]">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search title, subject, or slug…"
              className="h-12 border-border bg-elevated text-sm"
            />
            <a
              href="/new-task"
              className="flex h-12 items-center justify-center bg-accent px-5 text-sm font-semibold text-accent-foreground"
            >
              Create issue
            </a>
          </div>

          {issuesQuery.error ? (
            <div className="mt-5 border border-danger/20 bg-danger/5 p-6 text-sm text-danger">
              {issuesQuery.error instanceof Error
                ? issuesQuery.error.message
                : 'Could not load editorial state'}
            </div>
          ) : (
            <Card className="mt-5 border-border bg-elevated shadow-none">
              <CardContent className="divide-y divide-border p-0">
                {issuesQuery.isLoading ? (
                  <div className="px-6 py-20 text-center text-sm text-muted">
                    Loading canonical editorial state…
                  </div>
                ) : (
                  issues.map((issue) => (
                    <article
                      key={issue.id}
                      className="grid gap-5 px-6 py-6 lg:grid-cols-[minmax(0,1fr)_170px_120px] lg:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                          <h2 className="truncate text-base font-semibold">{issue.title}</h2>
                          <StatusBadge status={issue.status} />
                        </div>
                        <p className="mt-2 max-w-3xl text-sm leading-6 text-secondary">
                          {issue.subtitle || issue.previewText || 'No description yet.'}
                        </p>
                        <p className="mt-3 font-mono text-[10px] text-muted">/{issue.slug}</p>
                      </div>
                      <dl className="grid grid-cols-2 gap-3 text-xs lg:grid-cols-1">
                        <div>
                          <dt className="text-muted">Revision</dt>
                          <dd className="mt-1 font-semibold">
                            v{issue.version} · {issue.sourceCount} sources
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted">Updated</dt>
                          <dd className="mt-1 font-semibold">{relativeTime(issue.updatedAt)}</dd>
                        </div>
                      </dl>
                      <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted lg:text-right">
                        {issue.approvalStatus || 'No decision'}
                      </div>
                    </article>
                  ))
                )}
                {!issuesQuery.isLoading && issues.length === 0 ? (
                  <div className="px-6 py-20 text-center">
                    <p className="text-sm font-semibold">
                      {query ? 'No issues match this search' : 'No issues yet'}
                    </p>
                    <p className="mt-2 text-xs text-muted">
                      {query ? 'Try a broader phrase.' : 'Create a draft to start the pipeline.'}
                    </p>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
