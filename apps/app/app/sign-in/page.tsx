'use client';

import { Button, Card, CardContent, Input } from '@shipshitdev/ui';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { signIn } from '../lib/auth-client';

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setWorking(true);

    try {
      const result = await signIn.email({
        email,
        password,
        rememberMe: true,
      });
      if (result.error) {
        setError(result.error.message ?? 'Sign-in failed.');
        return;
      }
      const destination = new URLSearchParams(window.location.search).get('next');
      router.replace(destination?.startsWith('/') ? destination : '/overview');
      router.refresh();
    } catch {
      setError('Sign-in failed. Try again.');
    } finally {
      setWorking(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-primary px-5 py-12">
      <Card className="w-full max-w-md border-border bg-elevated shadow-none">
        <CardContent className="p-8">
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-agent">
            RelayPress / Operator
          </p>
          <h1 className="mt-4 text-2xl font-semibold tracking-[-0.04em]">
            Sign in to the control plane
          </h1>
          <p className="mt-2 text-[11px] leading-5 text-muted">
            Human approval, publication state, billing, and delivery authority.
          </p>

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
            <div>
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="password"
                  className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted"
                >
                  Password
                </label>
                <Link href="/forgot-password" className="text-[9px] font-semibold text-agent">
                  Forgot password?
                </Link>
              </div>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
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
              {working ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <p className="mt-6 text-center text-[10px] text-muted">
            First time here?{' '}
            <Link href="/sign-up" className="font-semibold text-agent">
              Create the operator account
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
