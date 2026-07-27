'use client';

import { Button, Card, CardContent, Input } from '@shipshitdev/ui';
import { useMemo, useState } from 'react';

export default function NewIssuePage() {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [summary, setSummary] = useState('');
  const [state, setState] = useState<'idle' | 'working' | 'created' | 'error'>('idle');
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
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (apiUrl) {
        const response = await fetch('/api/publishops/v1/issues', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!response.ok) throw new Error('Create failed');
      } else {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
      setState('created');
    } catch {
      setState('error');
    }
  }

  return (
    <>
      <header className="flex min-h-16 items-center justify-between border-b border-border px-6">
        <div>
          <h1 className="text-sm font-semibold">Compose a new issue</h1>
          <p className="mt-0.5 text-[11px] text-muted">
            The operator UI and agent API write the same structured draft.
          </p>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">Cmd N</span>
      </header>
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[1.15fr_0.85fr]">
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
                    The draft could not be created. Check the API connection.
                  </p>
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
