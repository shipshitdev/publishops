export type ContentBlock =
  | { type: 'heading'; text: string; level: 2 | 3 }
  | { type: 'paragraph'; text: string }
  | { type: 'quote'; text: string; attribution?: string }
  | { type: 'link'; title: string; url: string; summary?: string }
  | { type: 'divider' }
  | { type: 'paywall' };

export type IssueView = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  status: 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';
  subject: string;
  previewText: string | null;
  blocks: ContentBlock[];
  version: number;
  sourceCount: number;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | null;
  scheduledAt: string | null;
  publishedAt: string | null;
  updatedAt: string;
};

export type DeliveryResult = {
  provider: 'demo' | 'resend';
  broadcastId: string;
  scheduledAt: string | null;
};

export type ResendDeliveryEvent = {
  type: string;
  data?: {
    email_id?: string;
    to?: string[];
    broadcast_id?: string;
  };
};
