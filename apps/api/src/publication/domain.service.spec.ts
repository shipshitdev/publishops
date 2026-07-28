import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import type { PrismaService } from '../prisma/prisma.service';
import { DomainService } from './domain.service';
import type { PublicationService } from './publication.service';

const originalFetch = globalThis.fetch;
const originalToken = process.env.VERCEL_TOKEN;
const originalTeamId = process.env.VERCEL_TEAM_ID;
const originalProjectId = process.env.VERCEL_PUBLIC_PROJECT_ID;

function restore(name: string, value: string | undefined) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

beforeEach(() => {
  process.env.VERCEL_TOKEN = 'vercel-secret';
  process.env.VERCEL_TEAM_ID = 'team_shipshitdev';
  process.env.VERCEL_PUBLIC_PROJECT_ID = 'prj_publishops';
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  restore('VERCEL_TOKEN', originalToken);
  restore('VERCEL_TEAM_ID', originalTeamId);
  restore('VERCEL_PUBLIC_PROJECT_ID', originalProjectId);
});

describe('DomainService', () => {
  test('attaches a subdomain and persists Vercel current DNS instructions', async () => {
    const createdAt = new Date('2026-07-27T17:00:00.000Z');
    const create = mock(async ({ data }: { data: Record<string, unknown> }) => ({
      id: 'domain_1',
      ...data,
      isPrimary: false,
      error: null,
      createdAt,
    }));
    const prisma = {
      enabled: true,
      publicationDomain: {
        findUnique: mock(async () => null),
        create,
      },
    } as unknown as PrismaService;
    const publication = {
      ensurePublicationId: mock(async () => 'publication_1'),
    } as unknown as PublicationService;

    const fetchMock = mock(async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/v10/projects/')) {
        expect(init?.method).toBe('POST');
        expect(url).toContain('teamId=team_shipshitdev');
        return Response.json({
          name: 'brief.example.com',
          apexName: 'example.com',
          verified: false,
          verification: [
            {
              type: 'TXT',
              domain: '_vercel.brief.example.com',
              value: 'vc-domain-verify=brief.example.com,abc123',
            },
          ],
        });
      }
      return Response.json({
        recommendedCNAME: [{ rank: 1, value: 'current-target.vercel-dns-016.com.' }],
        recommendedIPv4: [{ rank: 1, value: ['216.150.1.1', '216.150.16.1'] }],
        misconfigured: true,
      });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await new DomainService(prisma, publication).add('brief.example.com');

    expect(result.status).toBe('PENDING');
    expect(result.dnsRecords).toEqual([
      {
        type: 'CNAME',
        name: 'brief',
        value: 'current-target.vercel-dns-016.com',
        purpose: 'routing',
      },
      {
        type: 'TXT',
        name: '_vercel.brief.example.com',
        value: 'vc-domain-verify=brief.example.com,abc123',
        purpose: 'ownership',
      },
    ]);
    expect(create).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test('uses both current recommended IPv4 values for an apex domain', async () => {
    const createdAt = new Date('2026-07-27T17:00:00.000Z');
    const prisma = {
      enabled: true,
      publicationDomain: {
        findUnique: mock(async () => null),
        create: mock(async ({ data }: { data: Record<string, unknown> }) => ({
          id: 'domain_2',
          ...data,
          isPrimary: false,
          error: null,
          createdAt,
        })),
      },
    } as unknown as PrismaService;
    const publication = {
      ensurePublicationId: mock(async () => 'publication_1'),
    } as unknown as PublicationService;
    globalThis.fetch = mock(async (input: string | URL) =>
      String(input).includes('/v10/projects/')
        ? Response.json({
            name: 'example.com',
            apexName: 'example.com',
            verified: false,
          })
        : Response.json({
            recommendedIPv4: [{ rank: 1, value: ['216.150.1.1', '216.150.16.1'] }],
          }),
    ) as unknown as typeof fetch;

    const result = await new DomainService(prisma, publication).add('example.com');
    expect(result.dnsRecords.map((record) => record.value)).toEqual([
      '216.150.1.1',
      '216.150.16.1',
    ]);
  });
});
