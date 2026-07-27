'use client';

import { Button, Card, CardContent, Input } from '@shipshitdev/ui';
import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { requestPasswordReset } from '../lib/auth-client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setWorking(true);

    try {
      const result = await requestPasswordReset({
        email,
        redirectTo: '/reset-password',
      });
      if (result.error) {
        setError(result.error.message ?? 'Password reset failed.');
        return;
      }
      setSent(true);
    } catch {
      setError('Password reset failed. Try again.');
    } finally {
      setWorking(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-primary px-5 py-12">
      <Card className="w-full max-w-md border-border bg-elevated shadow-none">
        <CardContent className="p-8">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-agent">
            RelayPress / Recovery
          </p>
          <h1 className="mt-4 text-2xl font-semibold tracking-[-0.04em]">
            Reset the operator password
          </h1>
          <p className="mt-2 text-[11px] leading-5 text-muted">
            {sent
              ? 'If that operator account exists, a reset link is on its way.'
              : 'Enter the operator email and RelayPress will send a one-time reset link.'}
          </p>

          {sent ? (
            <Button asChild className="mt-7 h-11 w-full">
              <Link href="/sign-in">Return to sign in</Link>
            </Button>
          ) : (
            <form className="mt-7 space-y-4" onSubmit={submit}>
              <div>
                <label
                  htmlFor="email"
                  className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted"
                >
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-2 h-11 border-border bg-secondary"
                />
              </div>
              {error ? (
                <p role="alert" className="text-[10px] text-danger">
                  {error}
                </p>
              ) : null}
              <Button type="submit" disabled={working} className="h-11 w-full">
                {working ? 'Sending reset link…' : 'Send reset link'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
