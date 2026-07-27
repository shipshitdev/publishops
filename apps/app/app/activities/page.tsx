import { Card, CardContent } from '@shipshitdev/ui';
import { activity } from '../lib/operator-data';

export default function ActivityPage() {
  return (
    <>
      <header className="flex min-h-16 items-center justify-between border-b border-border px-6">
        <div>
          <h1 className="text-sm font-semibold">Activity and delivery</h1>
          <p className="mt-0.5 text-[11px] text-muted">
            One audit trail across humans, agents, Stripe, and Resend.
          </p>
        </div>
        <button
          type="button"
          className="border border-border-strong px-3 py-2 font-mono text-[9px] uppercase tracking-[0.1em]"
        >
          Export JSONL
        </button>
      </header>
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-5xl">
          <Card className="border-border bg-elevated shadow-none">
            <CardContent className="p-0">
              <div className="grid grid-cols-[90px_1fr] border-b border-border px-5 py-3 font-mono text-[8px] uppercase tracking-[0.13em] text-muted md:grid-cols-[90px_150px_1fr_170px]">
                <span>Time</span>
                <span className="hidden md:block">Actor</span>
                <span>Operation</span>
                <span className="hidden md:block">Target</span>
              </div>
              <div className="divide-y divide-border">
                {activity.map((event) => (
                  <div
                    key={`${event.actor}-${event.time}`}
                    className="grid grid-cols-[90px_1fr] gap-0 px-5 py-4 text-[10px] md:grid-cols-[90px_150px_1fr_170px]"
                  >
                    <span className="font-mono text-muted">{event.time}</span>
                    <span className="hidden font-mono text-agent md:block">{event.actor}</span>
                    <span>{event.action}</span>
                    <span className="hidden truncate text-muted md:block">{event.target}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="border border-border bg-elevated p-4">
              <p className="font-mono text-[8px] uppercase text-muted">Webhook replay protection</p>
              <p className="mt-2 text-[11px] font-semibold text-success">
                Active · provider event IDs
              </p>
            </div>
            <div className="border border-border bg-elevated p-4">
              <p className="font-mono text-[8px] uppercase text-muted">Broadcast idempotency</p>
              <p className="mt-2 text-[11px] font-semibold text-success">
                Active · release checksum
              </p>
            </div>
            <div className="border border-border bg-elevated p-4">
              <p className="font-mono text-[8px] uppercase text-muted">Suppression sync</p>
              <p className="mt-2 text-[11px] font-semibold text-success">
                Bounce · complaint · suppressed
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
