'use client';

import { Button, Card, CardContent, Input } from '@shipshitdev/ui';
import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { signUp } from '../lib/auth-client';

export default function SignUpPage() {
  const [name, setName] = useState('Vincent');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setWorking(true);

    try {
      const result = await signUp.email({
        name,
        email,
        password,
        callbackURL: '/overview',
      });
      if (result.error) {
        setError(result.error.message ?? 'Account creation failed.');
        return;
      }
      setSent(true);
    } catch {
      setError('Account creation failed. Try again.');
    } finally {
      setWorking(false);
    }
  }

  if (sent) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-primary px-5 py-12">
        <Card className="w-full max-w-md border-border bg-elevated shadow-none">
          <CardContent className="p-8">
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-success">
              Verification sent
            </p>
            <h1 className="mt-4 text-2xl font-semibold tracking-[-0.04em]">Check your inbox</h1>
            <p className="mt-3 text-[11px] leading-5 text-muted">
              RelayPress sent a verification link to <strong>{email}</strong>. The operator session
              starts after that address is verified.
            </p>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-primary px-5 py-12">
      <Card className="w-full max-w-md border-border bg-elevated shadow-none">
        <CardContent className="p-8">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-agent">
            Invite-only bootstrap
          </p>
          <h1 className="mt-4 text-2xl font-semibold tracking-[-0.04em]">
            Create the operator account
          </h1>
          <p className="mt-2 text-[11px] leading-5 text-muted">
            Production registration is restricted to the configured operator allowlist.
          </p>

          <form className="mt-7 space-y-4" onSubmit={submit}>
            <div>
              <label
                htmlFor="name"
                className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted"
              >
                Name
              </label>
              <Input
                id="name"
                autoComplete="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-2 h-11 border-border bg-secondary"
              />
            </div>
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
            <div>
              <label
                htmlFor="password"
                className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted"
              >
                Password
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
              <p className="mt-2 text-[9px] text-muted">Minimum 12 characters.</p>
            </div>
            {error ? (
              <p role="alert" className="text-[10px] text-danger">
                {error}
              </p>
            ) : null}
            <Button type="submit" disabled={working} className="h-11 w-full">
              {working ? 'Creating account…' : 'Create operator account'}
            </Button>
          </form>

          <p className="mt-6 text-center text-[10px] text-muted">
            Already registered?{' '}
            <Link href="/sign-in" className="font-semibold text-agent">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
