'use client';

import { Button, Card, CardContent, Input } from '@shipshitdev/ui';
import { useMemo, useState } from 'react';
import { type OperatorIssue, operatorApi } from '../lib/operator-api';

export default function NewIssuePage() {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [summary, setSummary] = useState('');
  const [state, setState] = useState<'idle' | 'working' | 'created' | 'error'>('idle');
  const [createdIssue, setCreatedIssue] = useState<OperatorIssue | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const slug = useMemo(
    () =>
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, ''),
    [title],
  );

  async function createIssue(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState('working');
    const payload = {
      title,
      slug,
      subject,
      previewText: summary.slice(0, 140),
      blocks: [{ type: 'paragraph', text: summary }],
      createdBy: 'operator-workspace',
    };
    try {
      const issue = await operatorApi<OperatorIssue>('/v1/issues', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setCreatedIssue(issue);
      setMessage(null);
      setState('created');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The API rejected this draft');
      setState('error');
    }
  }

  return (
    <>
      <header className="flex min-h-[84px] items-center justify-between border-b border-border px-5 sm:px-8">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">Editorial</p>
          <h1 className="mt-1 text-xl font-semibold tracking-[-0.035em]">Compose issue</h1>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">⌘ N</span>
      </header>
      <div className="flex-1 overflow-y-auto p-4 sm:p-7 xl:p-10">
        <div className="mx-auto grid max-w-[1400px] gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(340px,0.7fr)]">
          <Card className="border-border bg-elevated shadow-none">
            <CardContent className="p-6">
              <form onSubmit={createIssue} className="space-y-5">
                <div>
                  <label
                    htmlFor="title"
                    className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-muted"
                  >
                    Working title
                  </label>
                  <Input
                    id="title"
                    required
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="A sharp claim, not a category"
                    className="mt-2 h-11 border-border bg-secondary"
                  />
                  <p className="mt-1 font-mono text-[8px] text-muted">
                    /{slug || 'generated-slug'}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="subject"
                    className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-muted"
                  >
                    Email subject
                  </label>
                  <Input
                    id="subject"
                    required
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    placeholder="Why this edition earns the open"
                    className="mt-2 h-11 border-border bg-secondary"
                  />
                </div>
                <div>
                  <label
                    htmlFor="summary"
                    className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-muted"
                  >
                    Opening block
                  </label>
                  <textarea
                    id="summary"
                    required
                    rows={9}
                    value={summary}
                    onChange={(event) => setSummary(event.target.value)}
                    placeholder="Start with the observation, evidence, or tension…"
                    className="mt-2 w-full resize-y rounded-md border border-border bg-secondary px-3 py-3 text-[12px] leading-6 outline-none focus:border-border-strong focus:ring-1 focus:ring-border-strong"
                  />
                </div>
                <div className="flex items-center justify-between border-t border-border pt-5">
                  <p className="max-w-sm text-[9px] leading-4 text-muted">
                    Creates revision v1 in DRAFT. Agents may add sources and revisions, but cannot
                    deliver it.
                  </p>
                  <Button type="submit" disabled={state === 'working' || state === 'created'}>
                    {state === 'working'
                      ? 'Creating…'
                      : state === 'created'
                        ? 'Draft created'
                        : 'Create draft'}
                  </Button>
                </div>
                {state === 'error' ? (
                  <p role="alert" className="text-[10px] text-danger">
                    {message}
                  </p>
                ) : null}
                {createdIssue ? (
                  <div className="border border-success/20 bg-success/5 p-4 text-xs text-success">
                    Draft <strong>{createdIssue.title}</strong> is now stored in Postgres as
                    revision v{createdIssue.version}.{' '}
                    <a href="/search" className="font-semibold underline">
                      Open issue library
                    </a>
                  </div>
                ) : null}
              </form>
            </CardContent>
          </Card>

          <div className="space-y-5">
            <Card className="border-border bg-[#171717] text-white shadow-none">
              <CardContent className="p-5">
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#f87558]">
                  Equivalent agent operation
                </p>
                <pre className="mt-5 overflow-x-auto font-mono text-[10px] leading-6 text-white/70">
                  <code>{`POST /v1/issues
Authorization: Bearer •••

{
  "title": ${JSON.stringify(title || '…')},
  "slug": ${JSON.stringify(slug || '…')},
  "subject": ${JSON.stringify(subject || '…')},
  "blocks": [
    { "type": "paragraph", … }
  ],
  "createdBy": "agent-id"
}`}</code>
                </pre>
              </CardContent>
            </Card>
            <Card className="border-border bg-elevated shadow-none">
              <CardContent className="p-5">
                <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
                  Workflow after creation
                </p>
                <ol className="mt-4 space-y-3 text-[10px] leading-5 text-secondary">
                  <li>
                    <span className="mr-2 text-agent">01</span>Attach primary sources
                  </li>
                  <li>
                    <span className="mr-2 text-agent">02</span>Create editorial revisions
                  </li>
                  <li>
                    <span className="mr-2 text-warning">03</span>Request human approval
                  </li>
                  <li>
                    <span className="mr-2 text-success">04</span>Approve exact revision
                  </li>
                  <li>
                    <span className="mr-2 text-done">05</span>Release to web + Resend
                  </li>
                </ol>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
