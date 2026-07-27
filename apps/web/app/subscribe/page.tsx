import type { Metadata } from 'next';
import { SiteHeader } from '../components/site-header';
import { SubscribeForm } from '../components/subscribe-form';

export const metadata: Metadata = {
  title: 'Subscribe',
  description: 'Join the free or member edition of RelayPress.',
};

type SubscribePageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SubscribePage({ searchParams }: SubscribePageProps) {
  const params = await searchParams;
  const success = params.status === 'success' || params.demo === 'success';
  return (
    <main>
      <SiteHeader />
      <section className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-24">
        <div className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              Choose your signal
            </p>
            <h1 className="mt-7 font-serif text-7xl leading-[0.88] tracking-[-0.06em] md:text-9xl">
              Read what comes after the dashboard.
            </h1>
            <p className="mt-8 max-w-xl font-serif text-2xl leading-9 text-secondary">
              Field notes for founders and operators turning agents into accountable parts of the
              company.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <article className="border border-border-strong bg-elevated p-7">
              <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted">
                Free edition
              </p>
              <p className="mt-6 font-serif text-5xl tracking-[-0.04em]">€0</p>
              <ul className="mt-8 space-y-3 text-sm leading-6 text-secondary">
                <li>→ Public field notes</li>
                <li>→ Complete web archive</li>
                <li>→ Portable one-click unsubscribe</li>
              </ul>
              <div className="mt-10">
                <SubscribeForm />
              </div>
            </article>
            <article className="border-2 border-accent bg-[#191815] p-7 text-[#f4f0e7]">
              <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#f87558]">
                Member edition
              </p>
              <p className="mt-6 font-serif text-5xl tracking-[-0.04em]">
                €12<span className="font-sans text-sm text-white/50"> / month</span>
              </p>
              <ul className="mt-8 space-y-3 text-sm leading-6 text-white/65">
                <li>→ Everything in free</li>
                <li>→ Operator notes and source packs</li>
                <li>→ Early product access</li>
                <li>→ Billing owned in Stripe</li>
              </ul>
              <div className="mt-10">
                <SubscribeForm paid />
              </div>
            </article>
          </div>
        </div>
        {success ? (
          <div role="status" className="mt-12 border-l-4 border-success bg-elevated p-5">
            <strong>Membership activated.</strong>
            <p className="mt-1 text-sm text-secondary">
              Stripe is the billing authority. Your publication entitlement will follow its webhook
              state.
            </p>
          </div>
        ) : null}
      </section>
    </main>
  );
}
