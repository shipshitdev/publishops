'use client';

import { Button, Card, CardContent, Input } from '@shipshitdev/ui';
import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { resetPassword } from '../lib/auth-client';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [complete, setComplete] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setWorking(true);

    try {
      const parameters = new URLSearchParams(window.location.search);
      const token = parameters.get('token');
      if (!token || parameters.has('error')) {
        setError('This reset link is invalid or expired.');
        return;
      }
      const result = await resetPassword({
        newPassword: password,
        token,
      });
      if (result.error) {
        setError(result.error.message ?? 'Password reset failed.');
        return;
      }
      setComplete(true);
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
            {complete ? 'Password updated' : 'Choose a new password'}
          </h1>
          <p className="mt-2 text-[11px] leading-5 text-muted">
            {complete
              ? 'The previous sessions were revoked. Sign in with the new operator password.'
              : 'Use at least 12 characters. This reset link can only be used once.'}
          </p>

          {complete ? (
            <Button asChild className="mt-7 h-11 w-full">
              <Link href="/sign-in">Sign in</Link>
            </Button>
          ) : (
            <form className="mt-7 space-y-4" onSubmit={submit}>
              <div>
                <label
                  htmlFor="password"
                  className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted"
                >
                  New password
                </label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-2 h-11 border-border bg-secondary"
                />
              </div>
              {error ? (
                <p role="alert" className="text-[10px] text-danger">
                  {error}
                </p>
              ) : null}
              <Button type="submit" disabled={working} className="h-11 w-full">
                {working ? 'Updating password…' : 'Update password'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
