import { createHash, randomBytes } from 'node:crypto';
import {
  ConflictException,
  GoneException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type {
  GiftInvitationView,
  MembershipOverview,
  MemberView,
  PublicGiftView,
} from './membership.types';
import { ProviderAdaptersService } from './provider-adapters.service';
import type { CreateGiftInvitationDto } from './publication.dto';
import { PublicationService } from './publication.service';

const GIFT_LIFETIME_VALUE_CENTS_PER_MONTH = 1200;
const GIFT_CURRENCY = 'EUR';
const GIFT_EXPIRY_DAYS = 30;

type DemoGift = GiftInvitationView & {
  tokenHash: string;
};

function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function publicGift(gift: GiftInvitationView): PublicGiftView {
  const claimable = gift.status === 'PENDING' && new Date(gift.expiresAt).getTime() > Date.now();
  return {
    email: gift.email.replace(/^(.)([^@]*)@/, (_match, first: string, middle: string) => {
      return `${first}${'•'.repeat(Math.min(Math.max(middle.length, 3), 8))}@`;
    }),
    name: gift.name,
    message: gift.message,
    status: claimable ? gift.status : gift.status === 'PENDING' ? 'EXPIRED' : gift.status,
    monthlyValueCents: gift.monthlyValueCents,
    currency: gift.currency,
    expiresAt: gift.expiresAt,
    claimable,
  };
}

@Injectable()
export class MembershipService {
  private readonly demoGifts = new Map<string, DemoGift>();
  private readonly demoMembers = new Map<string, MemberView>();

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(PublicationService) private readonly publication: PublicationService,
    @Inject(ProviderAdaptersService) private readonly providers: ProviderAdaptersService,
  ) {}

  private mapInvitation(row: {
    id: string;
    email: string;
    name: string | null;
    message: string | null;
    status: string;
    giftedBy: string;
    monthlyValueCents: number;
    currency: string;
    expiresAt: Date;
    acceptedAt: Date | null;
    createdAt: Date;
  }): GiftInvitationView {
    return {
      id: row.id,
      email: row.email,
      name: row.name,
      message: row.message,
      status: row.status as GiftInvitationView['status'],
      giftedBy: row.giftedBy,
      monthlyValueCents: row.monthlyValueCents,
      currency: row.currency,
      expiresAt: row.expiresAt.toISOString(),
      acceptedAt: row.acceptedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    };
  }

  private mapMember(row: {
    id: string;
    email: string;
    name: string | null;
    status: string;
    tier: string;
    complimentaryGrantedAt: Date | null;
    complimentaryGrantedBy: string | null;
    createdAt: Date;
    updatedAt: Date;
  }): MemberView {
    return {
      id: row.id,
      email: row.email,
      name: row.name,
      status: row.status,
      tier: row.tier as MemberView['tier'],
      complimentaryGrantedAt: row.complimentaryGrantedAt?.toISOString() ?? null,
      complimentaryGrantedBy: row.complimentaryGrantedBy,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async list(): Promise<MembershipOverview> {
    if (!this.prisma.enabled) {
      const members = [...this.demoMembers.values()];
      const invitations = [...this.demoGifts.values()].map(({ tokenHash: _, ...gift }) => ({
        ...gift,
        status:
          gift.status === 'PENDING' && new Date(gift.expiresAt).getTime() <= Date.now()
            ? ('EXPIRED' as const)
            : gift.status,
      }));
      return {
        members,
        invitations,
        counts: {
          active: members.filter((member) => member.status === 'ACTIVE').length,
          paid: members.filter((member) => member.tier === 'PAID').length,
          complimentary: members.filter((member) => member.tier === 'COMPLIMENTARY').length,
          pendingInvitations: invitations.filter((gift) => gift.status === 'PENDING').length,
        },
      };
    }
    const publicationId = await this.publication.ensurePublicationId();
    const [members, invitations, active, paid, complimentary, pendingInvitations] =
      await Promise.all([
        this.prisma.subscriber.findMany({
          where: { publicationId },
          orderBy: { updatedAt: 'desc' },
          take: 200,
        }),
        this.prisma.giftInvitation.findMany({
          where: { publicationId },
          orderBy: { createdAt: 'desc' },
          take: 100,
        }),
        this.prisma.subscriber.count({ where: { publicationId, status: 'ACTIVE' } }),
        this.prisma.subscriber.count({
          where: { publicationId, status: 'ACTIVE', tier: 'PAID' },
        }),
        this.prisma.subscriber.count({
          where: { publicationId, status: 'ACTIVE', tier: 'COMPLIMENTARY' },
        }),
        this.prisma.giftInvitation.count({
          where: { publicationId, status: 'PENDING', expiresAt: { gt: new Date() } },
        }),
      ]);
    const now = Date.now();
    const invitationViews = invitations.map((invitation) => {
      const view = this.mapInvitation(invitation);
      return view.status === 'PENDING' && invitation.expiresAt.getTime() <= now
        ? { ...view, status: 'EXPIRED' as const }
        : view;
    });
    return {
      members: members.map((member) => this.mapMember(member)),
      invitations: invitationViews,
      counts: { active, paid, complimentary, pendingInvitations },
    };
  }

  async invite(dto: CreateGiftInvitationDto, giftedBy: string): Promise<GiftInvitationView> {
    const email = normalizeEmail(dto.email);
    const rawToken = randomBytes(32).toString('base64url');
    const hash = tokenHash(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + GIFT_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

    if (!this.prisma.enabled) {
      const existingMember = this.demoMembers.get(email);
      if (existingMember?.tier === 'COMPLIMENTARY') {
        throw new ConflictException('This reader already has a complimentary membership');
      }
      for (const gift of this.demoGifts.values()) {
        if (gift.email === email && gift.status === 'PENDING') gift.status = 'REVOKED';
      }
      const id = `gift_${Date.now().toString(36)}`;
      const gift: DemoGift = {
        id,
        email,
        name: dto.name?.trim() || null,
        message: dto.message?.trim() || null,
        tokenHash: hash,
        status: 'PENDING',
        giftedBy,
        monthlyValueCents: GIFT_LIFETIME_VALUE_CENTS_PER_MONTH,
        currency: GIFT_CURRENCY,
        expiresAt: expiresAt.toISOString(),
        acceptedAt: null,
        createdAt: now.toISOString(),
      };
      this.demoGifts.set(id, gift);
      await this.providers.sendGiftInvitation({
        invitationId: id,
        email,
        name: dto.name,
        message: dto.message,
        claimUrl: `${process.env.PUBLIC_WEB_URL ?? 'http://localhost:3000'}/gift/${rawToken}`,
        giftedBy,
      });
      const { tokenHash: _, ...view } = gift;
      return view;
    }

    const publicationId = await this.publication.ensurePublicationId();
    const member = await this.prisma.subscriber.findUnique({
      where: { publicationId_email: { publicationId, email } },
    });
    if (member?.complimentaryGrantedAt) {
      throw new ConflictException('This reader already has a complimentary membership');
    }
    await this.prisma.giftInvitation.updateMany({
      where: { publicationId, email, status: 'PENDING' },
      data: { status: 'REVOKED' },
    });
    const invitation = await this.prisma.giftInvitation.create({
      data: {
        publicationId,
        email,
        name: dto.name?.trim() || null,
        message: dto.message?.trim() || null,
        tokenHash: hash,
        giftedBy,
        monthlyValueCents: GIFT_LIFETIME_VALUE_CENTS_PER_MONTH,
        currency: GIFT_CURRENCY,
        expiresAt,
      },
    });
    try {
      const emailProviderId = await this.providers.sendGiftInvitation({
        invitationId: invitation.id,
        email,
        name: dto.name,
        message: dto.message,
        claimUrl: `${process.env.PUBLIC_WEB_URL ?? 'http://localhost:3000'}/gift/${rawToken}`,
        giftedBy,
      });
      const sent = await this.prisma.giftInvitation.update({
        where: { id: invitation.id },
        data: { emailProviderId },
      });
      return this.mapInvitation(sent);
    } catch (error) {
      await this.prisma.giftInvitation.update({
        where: { id: invitation.id },
        data: { status: 'FAILED' },
      });
      throw error;
    }
  }

  async getGift(token: string): Promise<PublicGiftView> {
    const hash = tokenHash(token);
    if (!this.prisma.enabled) {
      const gift = [...this.demoGifts.values()].find((candidate) => candidate.tokenHash === hash);
      if (!gift) throw new NotFoundException('Gift invitation not found');
      return publicGift(gift);
    }
    const row = await this.prisma.giftInvitation.findUnique({ where: { tokenHash: hash } });
    if (!row) throw new NotFoundException('Gift invitation not found');
    return publicGift(this.mapInvitation(row));
  }

  async claim(token: string): Promise<{
    claimed: true;
    tier: 'PAID' | 'COMPLIMENTARY';
    email: string;
    idempotent: boolean;
  }> {
    const hash = tokenHash(token);
    if (!this.prisma.enabled) {
      const gift = [...this.demoGifts.values()].find((candidate) => candidate.tokenHash === hash);
      if (!gift) throw new NotFoundException('Gift invitation not found');
      if (gift.status === 'ACCEPTED') {
        const member = this.demoMembers.get(gift.email);
        return {
          claimed: true,
          tier: member?.tier === 'PAID' ? 'PAID' : 'COMPLIMENTARY',
          email: gift.email,
          idempotent: true,
        };
      }
      if (gift.status !== 'PENDING' || new Date(gift.expiresAt).getTime() <= Date.now()) {
        gift.status = 'EXPIRED';
        throw new GoneException('This gift invitation has expired');
      }
      const resendContactId = await this.providers.syncContact({
        email: gift.email,
        name: gift.name ?? undefined,
      });
      const now = new Date().toISOString();
      const existing = this.demoMembers.get(gift.email);
      const tier = existing?.tier === 'PAID' ? 'PAID' : 'COMPLIMENTARY';
      this.demoMembers.set(gift.email, {
        id: existing?.id ?? `sub_${Date.now().toString(36)}`,
        email: gift.email,
        name: gift.name,
        status: 'ACTIVE',
        tier,
        complimentaryGrantedAt: now,
        complimentaryGrantedBy: gift.giftedBy,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      });
      void resendContactId;
      gift.status = 'ACCEPTED';
      gift.acceptedAt = now;
      return { claimed: true, tier, email: gift.email, idempotent: false };
    }

    const gift = await this.prisma.giftInvitation.findUnique({
      where: { tokenHash: hash },
      include: { acceptedSubscriber: true },
    });
    if (!gift) throw new NotFoundException('Gift invitation not found');
    if (gift.status === 'ACCEPTED' && gift.acceptedSubscriber) {
      return {
        claimed: true,
        tier: gift.acceptedSubscriber.tier === 'PAID' ? 'PAID' : 'COMPLIMENTARY',
        email: gift.email,
        idempotent: true,
      };
    }
    if (gift.status !== 'PENDING' || gift.expiresAt.getTime() <= Date.now()) {
      if (gift.status === 'PENDING') {
        await this.prisma.giftInvitation.update({
          where: { id: gift.id },
          data: { status: 'EXPIRED' },
        });
      }
      throw new GoneException('This gift invitation has expired');
    }
    const resendContactId = await this.providers.syncContact({
      email: gift.email,
      name: gift.name ?? undefined,
    });
    const now = new Date();
    const result = await this.prisma.$transaction(async (transaction) => {
      const claimed = await transaction.giftInvitation.updateMany({
        where: { id: gift.id, status: 'PENDING' },
        data: { status: 'ACCEPTED', acceptedAt: now },
      });
      if (claimed.count !== 1) throw new ConflictException('This gift was already claimed');
      const existing = await transaction.subscriber.findUnique({
        where: {
          publicationId_email: { publicationId: gift.publicationId, email: gift.email },
        },
      });
      const subscriber = existing
        ? await transaction.subscriber.update({
            where: { id: existing.id },
            data: {
              name: gift.name ?? existing.name,
              status: 'ACTIVE',
              tier: existing.tier === 'PAID' ? 'PAID' : 'COMPLIMENTARY',
              consentAt: now,
              consentSource: 'founding-reader-gift',
              resendContactId,
              complimentaryGrantedAt: now,
              complimentaryGrantedBy: gift.giftedBy,
            },
          })
        : await transaction.subscriber.create({
            data: {
              publicationId: gift.publicationId,
              email: gift.email,
              name: gift.name,
              status: 'ACTIVE',
              tier: 'COMPLIMENTARY',
              consentAt: now,
              consentSource: 'founding-reader-gift',
              resendContactId,
              complimentaryGrantedAt: now,
              complimentaryGrantedBy: gift.giftedBy,
            },
          });
      await transaction.giftInvitation.update({
        where: { id: gift.id },
        data: { acceptedSubscriberId: subscriber.id },
      });
      return subscriber;
    });
    return {
      claimed: true,
      tier: result.tier === 'PAID' ? 'PAID' : 'COMPLIMENTARY',
      email: result.email,
      idempotent: false,
    };
  }
}
