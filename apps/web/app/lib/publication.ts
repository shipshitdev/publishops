import { headers } from 'next/headers';

export type ContentBlock =
  | { type: 'heading'; text: string; level: 2 | 3 }
  | { type: 'paragraph'; text: string }
  | { type: 'quote'; text: string; attribution?: string }
  | { type: 'link'; title: string; url: string; summary?: string }
  | { type: 'divider' }
  | { type: 'paywall' };

export type PublicIssue = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  subject: string;
  previewText: string | null;
  blocks: ContentBlock[];
  publishedAt: string | null;
};

export type PublicGift = {
  email: string;
  name: string | null;
  message: string | null;
  status: 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED' | 'FAILED';
  monthlyValueCents: number;
  currency: string;
  expiresAt: string;
  claimable: boolean;
};

const demoIssues: PublicIssue[] = [
  {
    id: 'iss_agent_publication',
    slug: 'the-agent-operated-publication',
    title: 'The agent-operated publication',
    subtitle: 'A field note on editorial software after the dashboard era.',
    subject: 'The publication stack is becoming an API',
    previewText: 'Why editorial state—not email delivery—is the durable layer.',
    publishedAt: '2026-07-24T07:00:00.000Z',
    blocks: [
      {
        type: 'paragraph',
        text: 'Software used to wait for a person to click through a dashboard. The next generation exposes durable, permissioned operations that agents can discover and execute.',
      },
      { type: 'heading', level: 2, text: 'The control plane is the product' },
      {
        type: 'paragraph',
        text: 'Models will change. Delivery vendors will change. The durable asset is the structured record of what was researched, approved, released, and learned.',
      },
      {
        type: 'quote',
        text: 'Own the publication state. Rent the pipes.',
        attribution: 'PublishOps operating principle',
      },
      { type: 'paywall' },
      { type: 'heading', level: 2, text: 'What we are building next' },
      {
        type: 'paragraph',
        text: 'Issue-level provenance, approval policies, portable audience entitlements, and feedback loops that make every future edition more useful.',
      },
    ],
  },
  {
    id: 'iss_ownership',
    slug: 'what-to-own',
    title: 'What to own when software gets cheap',
    subtitle: 'Distribution, context, and trust still compound.',
    subject: 'What to own when implementation gets cheap',
    previewText: 'A practical map of durable leverage after agents.',
    publishedAt: '2026-07-17T07:00:00.000Z',
    blocks: [
      {
        type: 'paragraph',
        text: 'Implementation cost is falling, but coordinated judgment remains scarce. The founder advantage shifts toward knowing what must be true and maintaining the systems that prove it.',
      },
    ],
  },
  {
    id: 'iss_approval',
    slug: 'approval-is-an-interface',
    title: 'Approval is an interface',
    subtitle: 'Human-in-the-loop should be a state machine, not a meeting.',
    subject: 'The missing API primitive is approval',
    previewText: 'Why agent safety starts with explicit state transitions.',
    publishedAt: '2026-07-10T07:00:00.000Z',
    blocks: [
      {
        type: 'paragraph',
        text: 'A reliable agent does not merely know how to act. It knows which actions require a different authority and leaves durable evidence when that authority is granted.',
      },
    ],
  },
];

export async function getPublishedIssues(): Promise<PublicIssue[]> {
  const apiUrl = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) return demoIssues;
  try {
    const requestHeaders = await headers();
    const hostname = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host');
    const response = await fetch(`${apiUrl}/v1/public/issues`, {
      headers: hostname ? { 'x-publication-host': hostname } : undefined,
      next: { revalidate: 60 },
    });
    if (!response.ok) return demoIssues;
    return (await response.json()) as PublicIssue[];
  } catch {
    return demoIssues;
  }
}

export async function getPublishedIssue(slug: string): Promise<PublicIssue | null> {
  const issues = await getPublishedIssues();
  return issues.find((issue) => issue.slug === slug) ?? null;
}

export async function getGift(token: string): Promise<PublicGift | null> {
  const apiUrl = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) return null;
  try {
    const response = await fetch(`${apiUrl}/v1/public/gifts/${encodeURIComponent(token)}`, {
      cache: 'no-store',
    });
    if (!response.ok) return null;
    return (await response.json()) as PublicGift;
  } catch {
    return null;
  }
}

export function formatIssueDate(value: string | null): string {
  if (!value) return 'Draft';
  return new Intl.DateTimeFormat('en', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value));
}
