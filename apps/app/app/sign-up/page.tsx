import { Button, Card, CardContent } from '@shipshitdev/ui';
import Link from 'next/link';

const capabilities = [
  {
    label: 'Agent API',
    detail: 'Structured editorial state, revisions, sources, and releases.',
  },
  {
    label: 'Human authority',
    detail: 'Exact-revision approvals before any newsletter can be delivered.',
  },
  {
    label: 'Owned distribution',
    detail: 'Your publication domain, audience records, and provider connections.',
  },
] as const;

export default function SignUpPage() {
  return (
    <main className="min-h-screen bg-primary px-5 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-5xl items-center">
        <Card className="w-full overflow-hidden border-border bg-elevated shadow-none">
          <CardContent className="grid p-0 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
            <section className="p-7 sm:p-10 lg:p-14">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">
                PublishOps / Paid access
              </p>
              <h1 className="mt-5 max-w-2xl text-4xl font-semibold leading-[1.02] tracking-[-0.06em] sm:text-5xl">
                New workspaces start behind the paywall.
              </h1>
              <p className="mt-5 max-w-xl text-sm leading-7 text-secondary">
                This control plane is private. Newsletter membership does not create an operator
                account or grant access to someone else&apos;s publication.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild className="h-12 px-6">
                  <a href="mailto:vincent@shipshit.dev?subject=PublishOps%20paid%20workspace%20access">
                    Request paid access
                  </a>
                </Button>
                <Button asChild variant="outline" className="h-12 px-6">
                  <Link href="/sign-in">Sign in to an existing workspace</Link>
                </Button>
              </div>

              <p className="mt-5 text-xs leading-5 text-muted">
                Self-serve checkout will open only when billing provisions an isolated workspace.
              </p>
            </section>

            <aside className="border-t border-border bg-secondary p-7 sm:p-10 lg:border-t-0 lg:border-l lg:p-12">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                A paid workspace includes
              </p>
              <div className="mt-6 divide-y divide-border border-y border-border">
                {capabilities.map((capability, index) => (
                  <div key={capability.label} className="grid grid-cols-[36px_1fr] gap-3 py-5">
                    <span className="font-mono text-[10px] text-accent">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold">{capability.label}</h2>
                      <p className="mt-1 text-xs leading-5 text-muted">{capability.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 border-l-2 border-success bg-elevated px-4 py-3">
                <p className="text-xs font-semibold">Existing operator accounts are unaffected.</p>
                <p className="mt-1 text-[11px] leading-5 text-muted">
                  Sign-in, verification, and password recovery remain available.
                </p>
              </div>
            </aside>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
