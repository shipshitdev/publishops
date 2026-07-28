'use client';

import { Button, Card, CardContent, Input } from '@shipshitdev/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  type GiftInvitation,
  type MembershipOverview,
  operatorApi,
  relativeTime,
} from '../lib/operator-api';

function invitationTone(status: GiftInvitation['status']): string {
  if (status === 'ACCEPTED') return 'border-success/25 bg-success/5 text-success';
  if (status === 'PENDING') return 'border-warning/25 bg-warning/5 text-warning';
  if (status === 'FAILED') return 'border-danger/25 bg-danger/5 text-danger';
  return 'border-border bg-secondary text-muted';
}

export default function MembersPage() {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const memberships = useQuery({
    queryKey: ['memberships'],
    queryFn: () => operatorApi<MembershipOverview>('/v1/members'),
  });
  const invitation = useMutation({
    mutationFn: () =>
      operatorApi<GiftInvitation>('/v1/gifts', {
        method: 'POST',
        body: JSON.stringify({
          email,
          name: name || undefined,
          message: message || undefined,
        }),
      }),
    onSuccess: async () => {
      setEmail('');
      setName('');
      setMessage('');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['memberships'] }),
        queryClient.invalidateQueries({ queryKey: ['overview'] }),
      ]);
    },
  });
  const recentInvitations = memberships.data?.invitations ?? [];
  const members = memberships.data?.members ?? [];

  return (
    <>
      <header className="flex min-h-[84px] items-center justify-between border-b border-border px-5 sm:px-8">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">Audience</p>
          <h1 className="mt-1 text-xl font-semibold tracking-[-0.035em]">Members</h1>
        </div>
        <span className="hidden font-mono text-[9px] uppercase tracking-[0.12em] text-muted sm:block">
          Stripe paid / Vincent gifted
        </span>
      </header>

      <div className="flex-1 overflow-y-auto p-4 sm:p-7 xl:p-10">
        <div className="mx-auto max-w-[1500px] space-y-5">
          {memberships.error ? (
            <div className="border border-danger/20 bg-danger/5 p-6 text-sm text-danger">
              {memberships.error instanceof Error
                ? memberships.error.message
                : 'Could not load membership state'}
            </div>
          ) : null}

          <section
            className="grid grid-cols-2 gap-3 xl:grid-cols-4"
            aria-label="Membership metrics"
          >
            {[
              ['Active readers', memberships.data?.counts.active ?? 0, 'Consented audience'],
              ['Paid', memberships.data?.counts.paid ?? 0, 'Stripe authority'],
              [
                'Complimentary',
                memberships.data?.counts.complimentary ?? 0,
                'Lifetime gifts claimed',
              ],
              [
                'Invitations',
                memberships.data?.counts.pendingInvitations ?? 0,
                'Waiting to be claimed',
              ],
            ].map(([label, value, detail]) => (
              <Card key={String(label)} className="border-border bg-elevated shadow-none">
                <CardContent className="p-5">
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
                    {label}
                  </p>
                  <p className="mt-4 text-3xl font-semibold tracking-[-0.05em]">{value}</p>
                  <p className="mt-2 text-[11px] text-secondary">{detail}</p>
                </CardContent>
              </Card>
            ))}
          </section>

          <section className="grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)] 2xl:grid-cols-[420px_minmax(0,1fr)]">
            <Card className="border-border bg-elevated shadow-none">
              <CardContent className="p-0">
                <div className="border-b border-border p-6">
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-accent">
                    Personal invitation
                  </p>
                  <h2 className="mt-3 text-xl font-semibold tracking-[-0.035em]">
                    Gift a Founding Reader membership
                  </h2>
                  <p className="mt-2 text-xs leading-5 text-secondary">
                    The recipient sees the real €12 monthly value, pays €0 forever, and joins only
                    after accepting.
                  </p>
                </div>
                <form
                  className="space-y-5 p-6"
                  onSubmit={(event) => {
                    event.preventDefault();
                    invitation.mutate();
                  }}
                >
                  <div>
                    <label
                      htmlFor="gift-email"
                      className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-muted"
                    >
                      Email
                    </label>
                    <Input
                      id="gift-email"
                      required
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="friend@company.com"
                      className="mt-2 h-11 border-border bg-secondary"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="gift-name"
                      className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-muted"
                    >
                      Name <span className="normal-case tracking-normal">(optional)</span>
                    </label>
                    <Input
                      id="gift-name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="First name"
                      className="mt-2 h-11 border-border bg-secondary"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="gift-message"
                      className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-muted"
                    >
                      Personal note <span className="normal-case tracking-normal">(optional)</span>
                    </label>
                    <textarea
                      id="gift-message"
                      rows={5}
                      maxLength={500}
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      placeholder="I thought you’d get something useful from this…"
                      className="mt-2 w-full resize-y rounded-md border border-border bg-secondary px-3 py-3 text-xs leading-6 outline-none focus:border-border-strong focus:ring-1 focus:ring-border-strong"
                    />
                  </div>
                  <Button type="submit" disabled={invitation.isPending} className="h-11 w-full">
                    {invitation.isPending ? 'Sending invitation…' : 'Send lifetime gift'}
                  </Button>
                  {invitation.isSuccess ? (
                    <p role="status" className="text-xs leading-5 text-success">
                      Invitation sent. Membership activates when the recipient accepts.
                    </p>
                  ) : null}
                  {invitation.error ? (
                    <p role="alert" className="text-xs leading-5 text-danger">
                      {invitation.error.message}
                    </p>
                  ) : null}
                </form>
              </CardContent>
            </Card>

            <div className="space-y-5">
              <Card className="border-border bg-elevated shadow-none">
                <CardContent className="p-0">
                  <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <div>
                      <h2 className="text-sm font-semibold">Gift invitations</h2>
                      <p className="mt-1 text-[11px] text-muted">
                        Claim links expire after 30 days. Membership is lifetime.
                      </p>
                    </div>
                    <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                      {recentInvitations.length} records
                    </span>
                  </div>
                  <div className="divide-y divide-border">
                    {recentInvitations.map((gift) => (
                      <article
                        key={gift.id}
                        className="grid gap-4 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {gift.name || gift.email}
                          </p>
                          <p className="mt-1 truncate text-[11px] text-secondary">{gift.email}</p>
                          <p className="mt-1 font-mono text-[8px] uppercase tracking-[0.1em] text-muted">
                            sent {relativeTime(gift.createdAt)}
                          </p>
                        </div>
                        <span
                          className={`w-fit border px-2 py-1 font-mono text-[8px] font-semibold uppercase tracking-[0.1em] ${invitationTone(gift.status)}`}
                        >
                          {gift.status}
                        </span>
                      </article>
                    ))}
                    {!memberships.isLoading && recentInvitations.length === 0 ? (
                      <p className="px-5 py-12 text-center text-xs text-muted">
                        No personal invitations sent yet.
                      </p>
                    ) : null}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border bg-elevated shadow-none">
                <CardContent className="p-0">
                  <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <div>
                      <h2 className="text-sm font-semibold">Reader entitlements</h2>
                      <p className="mt-1 text-[11px] text-muted">
                        Canonical membership state from Postgres.
                      </p>
                    </div>
                    <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                      {members.length} readers
                    </span>
                  </div>
                  <div className="divide-y divide-border">
                    {members.slice(0, 50).map((member) => (
                      <article
                        key={member.id}
                        className="grid gap-4 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_130px_110px] sm:items-center"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {member.name || member.email}
                          </p>
                          <p className="mt-1 truncate text-[11px] text-secondary">{member.email}</p>
                        </div>
                        <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-secondary">
                          {member.tier}
                        </span>
                        <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted sm:text-right">
                          {member.status}
                        </span>
                      </article>
                    ))}
                    {!memberships.isLoading && members.length === 0 ? (
                      <p className="px-5 py-12 text-center text-xs text-muted">
                        No readers have joined yet.
                      </p>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
