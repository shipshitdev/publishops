'use client';

import { Button, Card, CardContent } from '@shipshitdev/ui';
import { useState } from 'react';
import { StatusBadge } from '../components/status-badge';
import { operatorIssues } from '../lib/operator-data';

export default function ApprovalsPage() {
  const issue = operatorIssues.find((candidate) => candidate.status === 'IN_REVIEW');
  const [state, setState] = useState<'pending' | 'working' | 'approved'>('pending');

  async function approve() {
    if (!issue) return;
    setState('working');
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (apiUrl) {
        const response = await fetch(`/api/publishops/v1/issues/${issue.id}/approve`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ actor: 'vincent' }),
        });
        if (!response.ok) throw new Error('Approval failed');
      } else {
        await new Promise((resolve) => setTimeout(resolve, 450));
      }
      setState('approved');
    } catch {
      setState('pending');
    }
  }

  return (
    <>
      <header className="flex min-h-16 items-center justify-between border-b border-border px-6">
        <div>
          <h1 className="text-sm font-semibold">Approval inbox</h1>
          <p className="mt-0.5 text-[11px] text-muted">
            Decisions that require human authority before an agent can continue.
          </p>
        </div>
        <span className="border border-warning/30 bg-warning/5 px-2 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-warning">
          {state === 'approved' ? '0 waiting' : '1 waiting'}
        </span>
      </header>
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-4xl">
          {issue && state !== 'approved' ? (
            <Card className="border-warning/25 bg-elevated shadow-none">
              <CardContent className="p-0">
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                  <div className="flex items-center gap-3">
                    <StatusBadge status="IN_REVIEW" />
                    <span className="font-mono text-[9px] text-muted">requested 8m ago</span>
                  </div>
                  <span className="font-mono text-[9px] text-agent">research-agent → vincent</span>
                </div>
                <div className="grid gap-6 p-6 lg:grid-cols-[1fr_280px]">
                  <div>
                    <h2 className="text-xl font-semibold tracking-[-0.035em]">{issue.title}</h2>
                    <p className="mt-2 text-[12px] leading-6 text-secondary">{issue.subtitle}</p>
                    <dl className="mt-6 grid grid-cols-3 gap-3">
                      <div className="bg-secondary p-3">
                        <dt className="font-mono text-[8px] uppercase text-muted">Revision</dt>
                        <dd className="mt-1 text-sm font-semibold">v{issue.version}</dd>
                      </div>
                      <div className="bg-secondary p-3">
                        <dt className="font-mono text-[8px] uppercase text-muted">Sources</dt>
                        <dd className="mt-1 text-sm font-semibold">{issue.sources}</dd>
                      </div>
                      <div className="bg-secondary p-3">
                        <dt className="font-mono text-[8px] uppercase text-muted">Changes</dt>
                        <dd className="mt-1 text-sm font-semibold">+418 / −92</dd>
                      </div>
                    </dl>
                    <div className="mt-6 border-l-2 border-border-strong pl-4">
                      <p className="font-mono text-[8px] uppercase tracking-[0.12em] text-muted">
                        Agent note
                      </p>
                      <p className="mt-2 text-[11px] leading-5 text-secondary">
                        All factual claims link to primary sources. Subject line B has the stronger
                        curiosity gap without changing the claim.
                      </p>
                    </div>
                  </div>
                  <aside className="border border-border bg-secondary p-4">
                    <p className="font-mono text-[8px] uppercase tracking-[0.13em] text-muted">
                      Decision effects
                    </p>
                    <ul className="mt-4 space-y-3 text-[10px] leading-5 text-secondary">
                      <li>✓ Binds approval to revision v{issue.version}</li>
                      <li>✓ Unlocks schedule and publish operations</li>
                      <li>✓ Records actor and timestamp</li>
                      <li>× Does not send automatically</li>
                    </ul>
                    <div className="mt-6 space-y-2">
                      <Button onClick={approve} disabled={state === 'working'} className="w-full">
                        {state === 'working' ? 'Recording…' : 'Approve revision'}
                      </Button>
                      <Button variant="outline" className="w-full">
                        Return with note
                      </Button>
                    </div>
                  </aside>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="border border-dashed border-border-strong py-24 text-center">
              <p className="text-sm font-semibold">Approval queue clear</p>
              <p className="mt-2 text-[11px] text-muted">No agent is waiting on human authority.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
