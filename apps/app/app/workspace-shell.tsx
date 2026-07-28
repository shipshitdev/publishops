'use client';

import { Button, Input } from '@shipshitdev/ui';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { signOut, useSession } from './lib/auth-client';

const navigation = [
  { href: '/overview', label: 'Overview', caption: 'command' },
  { href: '/new-task', label: 'New issue', caption: 'compose' },
  { href: '/search', label: 'Issues', caption: 'library' },
  { href: '/inbox', label: 'Approvals', caption: 'authority' },
  { href: '/members', label: 'Members', caption: 'audience' },
  { href: '/domains', label: 'Domains', caption: 'routing' },
  { href: '/activities', label: 'Activity', caption: 'audit' },
] as const;

function RelayMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 5h7v7H4zM13 12h7v7h-7z" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M11 8.5h2.5a3 3 0 0 1 3 3V12M13 15.5h-2.5a3 3 0 0 1-3-3V12"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [searchOpen, setSearchOpen] = useState(false);
  const isPublicAuthPath = ['/forgot-password', '/reset-password', '/sign-in', '/sign-up'].includes(
    pathname,
  );

  useEffect(() => {
    if (isPublicAuthPath) return;
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
      if ((event.metaKey || event.ctrlKey) && event.key === 'n') {
        event.preventDefault();
        window.location.assign('/new-task');
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isPublicAuthPath]);

  if (isPublicAuthPath) return children;

  return (
    <>
      <div className="flex h-dvh overflow-hidden max-sm:flex-col">
        <div className="shrink-0 border-b border-border bg-secondary sm:hidden">
          <div className="flex h-14 items-center gap-2 px-3">
            <div className="flex h-8 w-8 items-center justify-center bg-accent text-accent-foreground">
              <RelayMark />
            </div>
            <div className="min-w-0">
              <span className="block text-sm font-semibold tracking-[-0.02em] text-primary">
                PublishOps
              </span>
              <span className="block font-mono text-[8px] uppercase tracking-[0.12em] text-muted">
                Operator
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="ml-auto h-8 border border-border-strong px-3 font-mono text-[9px] uppercase tracking-[0.1em]"
            >
              Search
            </button>
            <a
              href="/new-task"
              className="flex h-8 items-center bg-accent px-3 font-mono text-[9px] uppercase tracking-[0.1em] text-accent-foreground"
            >
              + Issue
            </a>
          </div>
          <nav
            aria-label="Mobile workspace navigation"
            className="grid grid-cols-3 border-t border-border"
          >
            {navigation.map((item) => (
              <a
                key={item.href}
                href={item.href}
                aria-current={pathname === item.href ? 'page' : undefined}
                className={[
                  'truncate border-r border-border px-1 py-2 text-center text-[9px] text-secondary last:border-r-0',
                  pathname === item.href ? 'bg-elevated font-semibold text-primary' : '',
                ].join(' ')}
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <aside className="hidden w-[272px] shrink-0 flex-col border-r border-border bg-secondary sm:flex">
          <div className="flex min-h-[84px] items-center gap-3 border-b border-border px-5">
            <div className="flex h-10 w-10 items-center justify-center bg-accent text-accent-foreground">
              <RelayMark />
            </div>
            <div>
              <span className="block text-base font-semibold tracking-[-0.03em] text-primary">
                PublishOps
              </span>
              <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
                Human control plane
              </span>
            </div>
          </div>

          <div className="space-y-2 border-b border-border px-3 py-4">
            <Button asChild className="h-11 w-full justify-start rounded-md text-sm">
              <a href="/new-task">
                ＋ New issue <kbd className="ml-auto font-mono text-[10px] opacity-60">⌘N</kbd>
              </a>
            </Button>
            <Button
              variant="ghost"
              onClick={() => setSearchOpen(true)}
              className="h-10 w-full justify-start text-sm"
            >
              ⌕ Search <kbd className="ml-auto font-mono text-[10px] text-muted">⌘K</kbd>
            </Button>
          </div>

          <nav aria-label="Workspace navigation" className="mt-5 space-y-1 px-3">
            <p className="px-3 pb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
              Publication
            </p>
            {navigation.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={[
                  'flex min-h-11 items-center justify-between rounded-md px-3 text-sm text-secondary transition hover:bg-hover hover:text-primary',
                  pathname === item.href ? 'bg-elevated font-semibold text-primary shadow-sm' : '',
                ].join(' ')}
              >
                <span>{item.label}</span>
                <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-muted">
                  {item.caption}
                </span>
              </a>
            ))}
          </nav>

          <div className="mt-auto border-t border-border p-4">
            <div className="flex items-center gap-3 rounded-md border border-border bg-elevated px-3 py-3">
              <span className="h-2 w-2 rounded-full bg-success" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">Human approval enforced</p>
                <p className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-muted">
                  No autonomous sends
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 px-1">
              <p className="min-w-0 truncate text-[10px] text-muted">
                {session?.user.email ?? 'operator'}
              </p>
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  window.location.assign('/sign-in');
                }}
                className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted hover:text-primary"
              >
                Sign out
              </button>
            </div>
          </div>
        </aside>
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-primary">
          {children}
        </main>
      </div>

      {searchOpen
        ? createPortal(
            <div className="fixed inset-0 z-50 flex items-start justify-center pt-[18vh]">
              <button
                type="button"
                aria-label="Close search"
                className="fixed inset-0 bg-slate-950/35 backdrop-blur-sm"
                onClick={() => setSearchOpen(false)}
              />
              <div className="relative w-full max-w-xl overflow-hidden rounded-xl border border-border bg-elevated shadow-2xl">
                <div className="border-b border-border p-3">
                  <Input
                    autoFocus
                    placeholder="Search issues, sources, subscribers…"
                    className="border-0 bg-transparent focus-visible:ring-0"
                  />
                </div>
                <div className="p-2">
                  <p className="px-2 py-2 font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
                    Jump to
                  </p>
                  {navigation.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between rounded-md px-3 py-2.5 text-[12px] hover:bg-hover"
                    >
                      <span>{item.label}</span>
                      <span className="font-mono text-[9px] text-muted">{item.href}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
