'use client';

import { useState } from 'react';

type SubscribeFormProps = {
  paid?: boolean;
};

export function SubscribeForm({ paid = false }: SubscribeFormProps) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'working' | 'success' | 'error'>('idle');
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState('working');
    try {
      if (!apiUrl) {
        await new Promise((resolve) => setTimeout(resolve, 450));
        if (paid) {
          window.location.assign('/subscribe?demo=success');
          return;
        }
        setState('success');
        return;
      }
      const endpoint = paid ? '/v1/public/billing/checkout' : '/v1/public/subscribe';
      const response = await fetch(`${apiUrl}${endpoint}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-publication-host': window.location.hostname,
        },
        body: JSON.stringify(paid ? { email } : { email, consentSource: 'publishops-web' }),
      });
      if (!response.ok) throw new Error('Request failed');
      const body = (await response.json()) as { url?: string };
      if (paid && body.url) {
        window.location.assign(body.url);
        return;
      }
      setState('success');
    } catch {
      setState('error');
    }
  }

  if (state === 'success') {
    return (
      <p role="status" className="font-mono text-xs uppercase tracking-[0.14em] text-success">
        You’re on the list. Check your inbox.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="sr-only" htmlFor={paid ? 'paid-email' : 'free-email'}>
        Email address
      </label>
      <input
        id={paid ? 'paid-email' : 'free-email'}
        required
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="you@company.com"
        className="min-h-12 min-w-0 flex-1 border border-border-strong bg-elevated px-4 font-sans text-sm text-primary caret-[var(--text-primary)] outline-none transition placeholder:text-muted placeholder:opacity-100 focus:border-accent focus:ring-2 focus:ring-accent/20"
      />
      <button
        type="submit"
        disabled={state === 'working'}
        className="min-h-12 bg-accent px-5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-accent-foreground transition hover:bg-accent-hover disabled:cursor-wait disabled:opacity-60"
      >
        {state === 'working' ? 'Connecting…' : paid ? 'Become a member' : 'Subscribe free'}
      </button>
      {state === 'error' ? (
        <p role="alert" className="text-xs text-danger">
          Could not connect. Try again.
        </p>
      ) : null}
      <p className="text-[11px] leading-5 text-muted">
        No spam. One-click unsubscribe. Your consent stays portable.
      </p>
    </form>
  );
}
