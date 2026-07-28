import { describe, expect, mock, test } from 'bun:test';
import type { PrismaService } from '../prisma/prisma.service';
import { MembershipService } from './membership.service';
import type { ProviderAdaptersService } from './provider-adapters.service';
import type { PublicationService } from './publication.service';

function createService() {
  let claimUrl = '';
  const providers = {
    sendGiftInvitation: mock(async (input: { claimUrl: string }) => {
      claimUrl = input.claimUrl;
      return 'email_gift_1';
    }),
    syncContact: mock(async () => 'contact_1'),
  } as unknown as ProviderAdaptersService;
  const prisma = { enabled: false } as PrismaService;
  const publication = {} as PublicationService;
  return {
    service: new MembershipService(prisma, publication, providers),
    providers,
    getToken: () => claimUrl.split('/').at(-1) ?? '',
  };
}

describe('MembershipService Founding Reader gifts', () => {
  test('requires a recipient claim before granting lifetime complimentary access', async () => {
    const { service, providers, getToken } = createService();
    const invitation = await service.invite(
      {
        email: 'FRIEND@EXAMPLE.COM ',
        name: 'Ada',
        message: 'You should be in the first group.',
      },
      'vincent@shipshit.dev',
    );

    expect(invitation.status).toBe('PENDING');
    expect(invitation.monthlyValueCents).toBe(1200);
    expect(invitation.currency).toBe('EUR');
    expect(providers.sendGiftInvitation).toHaveBeenCalledTimes(1);

    const gift = await service.getGift(getToken());
    expect(gift.email).toBe('f•••••@example.com');
    expect(gift.claimable).toBe(true);
    expect((await service.list()).counts.complimentary).toBe(0);

    const claim = await service.claim(getToken());
    expect(claim).toEqual({
      claimed: true,
      tier: 'COMPLIMENTARY',
      email: 'friend@example.com',
      idempotent: false,
    });
    expect(providers.syncContact).toHaveBeenCalledTimes(1);

    const state = await service.list();
    expect(state.counts.complimentary).toBe(1);
    expect(state.counts.pendingInvitations).toBe(0);
    expect(state.members[0]?.complimentaryGrantedBy).toBe('vincent@shipshit.dev');
  });

  test('treats a repeated claim as idempotent', async () => {
    const { service, providers, getToken } = createService();
    await service.invite({ email: 'reader@example.com' }, 'vincent@shipshit.dev');
    await service.claim(getToken());

    const retry = await service.claim(getToken());

    expect(retry.idempotent).toBe(true);
    expect(retry.tier).toBe('COMPLIMENTARY');
    expect(providers.syncContact).toHaveBeenCalledTimes(1);
  });
});
