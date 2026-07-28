export type GiftInvitationState = 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED' | 'FAILED';

export type GiftInvitationView = {
  id: string;
  email: string;
  name: string | null;
  message: string | null;
  status: GiftInvitationState;
  giftedBy: string;
  monthlyValueCents: number;
  currency: string;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
};

export type MemberView = {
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

export type MembershipOverview = {
  members: MemberView[];
  invitations: GiftInvitationView[];
  counts: {
    active: number;
    paid: number;
    complimentary: number;
    pendingInvitations: number;
  };
};

export type PublicGiftView = {
  email: string;
  name: string | null;
  message: string | null;
  status: GiftInvitationState;
  monthlyValueCents: number;
  currency: string;
  expiresAt: string;
  claimable: boolean;
};
