import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SiteHeader } from '../../components/site-header';
import { getGift } from '../../lib/publication';
import { GiftClaim } from './gift-claim';

type GiftPageProps = {
  params: Promise<{ token: string }>;
};

export const metadata: Metadata = {
  title: 'Your Founding Reader gift',
  description: 'Accept a complimentary lifetime PublishOps membership.',
  robots: { index: false, follow: false },
};

export default async function GiftPage({ params }: GiftPageProps) {
  const { token } = await params;
  const gift = await getGift(token);
  if (!gift) notFound();

  const value = new Intl.NumberFormat('en', {
    style: 'currency',
    currency: gift.currency,
    maximumFractionDigits: 0,
  }).format(gift.monthlyValueCents / 100);

  return (
    <main className="min-h-screen">
      <SiteHeader />
      <section className="mx-auto grid max-w-[1180px] gap-0 border-x border-border lg:grid-cols-[1.15fr_0.85fr]">
        <div className="px-5 py-16 md:px-12 md:py-24 lg:min-h-[calc(100vh-82px)] lg:border-r lg:border-border lg:px-16">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
            PublishOps / Founding Reader
          </p>
          <h1 className="mt-8 max-w-3xl font-serif text-[clamp(4.5rem,9vw,8rem)] leading-[0.83] tracking-[-0.065em]">
            This membership is a gift.
          </h1>
          <p className="mt-9 max-w-xl font-serif text-2xl leading-9 text-secondary">
            Vincent invited you personally. Your access is complimentary for life—no card, checkout,
            or renewal.
          </p>
          {gift.message ? (
            <blockquote className="mt-10 max-w-xl border-l-2 border-accent pl-6 font-serif text-2xl leading-9">
              “{gift.message}”
            </blockquote>
          ) : null}
        </div>

        <aside className="bg-secondary px-5 py-12 md:px-12 lg:flex lg:items-center lg:px-14">
          <div className="w-full">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              Complimentary lifetime access
            </p>
            <div className="mt-6 border-y border-border-strong py-7">
              <div className="flex items-end justify-between gap-4">
                <span className="font-serif text-6xl tracking-[-0.05em]">{value}</span>
                <span className="pb-2 text-sm text-muted">usual monthly price</span>
              </div>
              <dl className="mt-8 space-y-4 text-sm">
                <div className="flex justify-between gap-6">
                  <dt className="text-muted">Invited reader</dt>
                  <dd className="font-mono text-xs">{gift.email}</dd>
                </div>
                <div className="flex justify-between gap-6">
                  <dt className="text-muted">Your price</dt>
                  <dd className="font-semibold text-success">€0 forever</dd>
                </div>
                <div className="flex justify-between gap-6">
                  <dt className="text-muted">Billing details</dt>
                  <dd>No card required</dd>
                </div>
              </dl>
            </div>

            <div className="mt-8">
              {gift.claimable ? (
                <GiftClaim token={token} />
              ) : gift.status === 'ACCEPTED' ? (
                <div className="border-l-4 border-success bg-elevated p-5">
                  <p className="font-semibold">This gift has already been accepted.</p>
                  <p className="mt-1 text-sm text-secondary">The lifetime membership is active.</p>
                </div>
              ) : (
                <div className="border-l-4 border-warning bg-elevated p-5">
                  <p className="font-semibold">This invitation is no longer active.</p>
                  <p className="mt-1 text-sm text-secondary">
                    Ask Vincent to send you a fresh invitation.
                  </p>
                </div>
              )}
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}
