'use client';

import { useState } from 'react';

export function GiftClaim({ token }: { token: string }) {
  const [state, setState] = useState<'idle' | 'working' | 'claimed' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  async function claim() {
    setState('working');
    setMessage(null);
    try {
      if (!apiUrl) throw new Error('PublishOps is not connected');
      const response = await fetch(`${apiUrl}/v1/public/gifts/${encodeURIComponent(token)}/claim`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      });
      const body = (await response.json().catch(() => ({}))) as {
        message?: string;
      };
      if (!response.ok) throw new Error(body.message || 'The invitation could not be claimed');
      setState('claimed');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The invitation could not be claimed');
      setState('error');
    }
  }

  if (state === 'claimed') {
    return (
      <div role="status" className="border-l-4 border-success bg-elevated p-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-success">
          Membership active
        </p>
        <p className="mt-3 font-serif text-3xl tracking-[-0.03em]">The gift is yours.</p>
        <p className="mt-2 text-sm leading-6 text-secondary">
          You’re now a complimentary Founding Reader. The next edition will arrive by email.
        </p>
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        disabled={state === 'working'}
        onClick={() => void claim()}
        className="min-h-14 w-full bg-accent px-6 font-mono text-xs font-semibold uppercase tracking-[0.13em] text-accent-foreground transition hover:bg-accent-hover disabled:cursor-wait disabled:opacity-60"
      >
        {state === 'working' ? 'Accepting…' : 'Accept lifetime membership'}
      </button>
      {state === 'error' ? (
        <p role="alert" className="mt-3 text-sm text-danger">
          {message}
        </p>
      ) : null}
      <p className="mt-4 text-[11px] leading-5 text-muted">
        By accepting, you consent to receive PublishOps by email. Every edition includes one-click
        unsubscribe.
      </p>
    </div>
  );
}
