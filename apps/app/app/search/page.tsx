'use client';

import { Card, CardContent, Input } from '@shipshitdev/ui';
import { useMemo, useState } from 'react';
import { StatusBadge } from '../components/status-badge';
import { operatorIssues } from '../lib/operator-data';

export default function IssuesPage() {
  const [query, setQuery] = useState('');
  const issues = useMemo(
    () =>
      operatorIssues.filter((issue) =>
        `${issue.title} ${issue.subtitle} ${issue.subject}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [query],
  );
  return (
    <>
      <header className="flex min-h-16 items-center justify-between border-b border-border px-6">
        <div>
          <h1 className="text-sm font-semibold">Issue library</h1>
          <p className="mt-0.5 text-[11px] text-muted">
            Search drafts, revisions, sources, and releases.
          </p>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
          {issues.length} results
        </span>
      </header>
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-5xl">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search editorial state…"
            className="h-11 border-border bg-elevated"
          />
          <Card className="mt-4 border-border bg-elevated shadow-none">
            <CardContent className="divide-y divide-border p-0">
              {issues.map((issue) => (
                <article
                  key={issue.id}
                  className="grid gap-4 px-5 py-5 md:grid-cols-[1fr_auto] md:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-[13px] font-semibold">{issue.title}</h2>
                      <StatusBadge status={issue.status} />
                    </div>
                    <p className="mt-2 text-[11px] text-secondary">{issue.subtitle}</p>
                    <p className="mt-3 font-mono text-[9px] text-muted">
                      {issue.id} · revision {issue.version} · {issue.sources} sources
                    </p>
                  </div>
                  <button
                    type="button"
                    className="border border-border-strong px-3 py-2 font-mono text-[9px] uppercase tracking-[0.1em] hover:border-agent hover:text-agent"
                  >
                    Inspect
                  </button>
                </article>
              ))}
              {issues.length === 0 ? (
                <div className="px-5 py-16 text-center text-[11px] text-muted">
                  No editorial records match this query.
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
