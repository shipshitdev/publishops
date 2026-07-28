import { describe, expect, mock, test } from 'bun:test';
import { ConflictException } from '@nestjs/common';
import type Stripe from 'stripe';
import type { PrismaService } from '../prisma/prisma.service';
import type { ProviderAdaptersService } from './provider-adapters.service';
import { PublicationService } from './publication.service';

function createService() {
  const deliver = mock(async (input: { issueId: string; scheduledAt?: string }) => ({
    provider: 'demo' as const,
    broadcastId: `demo_${input.issueId}`,
    scheduledAt: input.scheduledAt ?? null,
  }));
  const providers = {
    deliver,
    syncContact: mock(async () => null),
  } as unknown as ProviderAdaptersService;
  const prisma = { enabled: false } as PrismaService;
  return { service: new PublicationService(prisma, providers), deliver };
}

describe('PublicationService approval boundary', () => {
  test('rejects delivery for a draft without human approval', async () => {
    const { service, deliver } = createService();

    await expect(service.publish('iss_software_margin', 'vincent')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(deliver).not.toHaveBeenCalled();
  });

  test('delivers an approved revision once and reuses the release on retry', async () => {
    const { service, deliver } = createService();
    await service.requestApproval('iss_software_margin', { actor: 'editor-agent' });
    await service.approve('iss_software_margin', { actor: 'vincent' });

    const first = await service.publish('iss_software_margin', 'vincent');
    const retry = await service.publish('iss_software_margin', 'vincent');

    expect(first.idempotent).toBe(false);
    expect(retry.idempotent).toBe(true);
    expect(retry.releaseId).toBe(first.releaseId);
    expect(deliver).toHaveBeenCalledTimes(1);
  });
});

describe('PublicationService Stripe entitlement state', () => {
  test('restores a lifetime gift after a paid subscription is cancelled', async () => {
    const update = mock(async () => ({}));
    const prisma = {
      enabled: true,
      webhookEvent: {
        findUnique: mock(async () => null),
        create: mock(async () => ({})),
      },
      subscriber: {
        findUnique: mock(async () => ({
          id: 'subscriber_1',
          complimentaryGrantedAt: new Date('2026-07-28T10:00:00.000Z'),
        })),
        update,
      },
    } as unknown as PrismaService;
    const providers = {} as ProviderAdaptersService;
    const service = new PublicationService(prisma, providers);
    const event = {
      id: 'evt_subscription_deleted',
      type: 'customer.subscription.deleted',
      data: { object: { id: 'sub_stripe_1' } },
    } as Stripe.Event;

    await service.handleStripeEvent(event);

    expect(update).toHaveBeenCalledWith({
      where: { id: 'subscriber_1' },
      data: { tier: 'COMPLIMENTARY', stripeSubscriptionId: null },
    });
  });
});
