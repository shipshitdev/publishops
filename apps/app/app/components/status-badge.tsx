const styles = {
  DRAFT: 'border-border-strong bg-tertiary text-secondary',
  IN_REVIEW: 'border-warning/30 bg-warning/10 text-warning',
  APPROVED: 'border-success/30 bg-success/10 text-success',
  SCHEDULED: 'border-agent/30 bg-agent/10 text-agent',
  PUBLISHED: 'border-done/30 bg-done/10 text-done',
  ARCHIVED: 'border-border-strong bg-secondary text-muted',
} as const;

export function StatusBadge({ status }: { status: keyof typeof styles }) {
  return (
    <span
      className={`inline-flex border px-2 py-1 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] ${styles[status]}`}
    >
      {status.replace('_', ' ')}
    </span>
  );
}
