export type IssueStatus =
  | 'DRAFT'
  | 'IN_REVIEW'
  | 'APPROVED'
  | 'SCHEDULED'
  | 'PUBLISHED'
  | 'ARCHIVED';

export type OperatorIssue = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  status: IssueStatus;
  subject: string;
  previewText: string | null;
  version: number;
  sourceCount: number;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | null;
  scheduledAt: string | null;
  publishedAt: string | null;
  updatedAt: string;
};

export type Overview = {
  mode: 'production' | 'demo';
  issues: number;
  published: number;
  pendingApprovals: number;
  subscribers: number;
  paidSubscribers: number;
  complimentarySubscribers: number;
  latestIssues: OperatorIssue[];
};

export type Delivery = {
  id: string;
  releaseId: string;
  issue: string;
  provider: string;
  status: string;
  recipients: number;
  delivered: number;
  bounced: number;
  complained: number;
  scheduledAt?: string | null;
  sentAt: string | null;
};

export type Member = {
  id: string;
  email: string;
  name: string | null;
  status: string;
  tier: 'FREE' | 'PAID' | 'COMPLIMENTARY';
  complimentaryGrantedAt: string | null;
  complimentaryGrantedBy: string | null;
  createdAt: string;
  updatedAt: string;
};

export type GiftInvitation = {
  id: string;
  email: string;
  name: string | null;
  message: string | null;
  status: 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED' | 'FAILED';
  giftedBy: string;
  monthlyValueCents: number;
  currency: string;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
};

export type MembershipOverview = {
  members: Member[];
  invitations: GiftInvitation[];
  counts: {
    active: number;
    paid: number;
    complimentary: number;
    pendingInvitations: number;
  };
};

export type Health = {
  status: 'ok';
  mode: 'production' | 'demo';
  providers: {
    resend: boolean;
    stripe: boolean;
    postgres: boolean;
    vercelDomains: boolean;
  };
};

type ApiErrorPayload = {
  message?: string | string[];
  error?: string;
};

export async function operatorApi<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/publishops${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...init?.headers,
    },
  });
  const payload = (await response.json().catch(() => ({}))) as T & ApiErrorPayload;
  if (!response.ok) {
    const message = Array.isArray(payload.message) ? payload.message.join(', ') : payload.message;
    throw new Error(message || payload.error || `PublishOps API returned ${response.status}`);
  }
  return payload;
}

export function relativeTime(value: string | null | undefined): string {
  if (!value) return 'Never';
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return 'Unknown';
  const seconds = Math.round((timestamp - Date.now()) / 1000);
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const ranges: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['week', 604_800],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ];
  for (const [unit, size] of ranges) {
    if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit);
  }
  return 'just now';
}

export function deliveryRate(delivery: Delivery | undefined): string {
  if (!delivery?.recipients) return '—';
  return `${((delivery.delivered / delivery.recipients) * 100).toFixed(1)}%`;
}
