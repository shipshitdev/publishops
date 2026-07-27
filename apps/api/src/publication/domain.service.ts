import {
  BadGatewayException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { normalizeHostname } from './domain-name';
import { PublicationService } from './publication.service';

type VerificationChallenge = {
  type?: string;
  domain?: string;
  value?: string;
  reason?: string;
};

type VercelProjectDomain = {
  name: string;
  apexName: string;
  verified: boolean;
  verification?: VerificationChallenge[];
};

type VercelDomainConfig = {
  recommendedIPv4?: Array<{ rank: number; value: string[] }>;
  recommendedCNAME?: Array<{ rank: number; value: string }>;
  misconfigured?: boolean;
};

type DnsRecord = {
  type: 'A' | 'CNAME' | 'TXT';
  name: string;
  value: string;
  purpose: 'routing' | 'ownership';
};

type DomainView = {
  id: string;
  hostname: string;
  status: 'PENDING' | 'VERIFIED' | 'ERROR';
  isPrimary: boolean;
  verified: boolean;
  dnsRecords: DnsRecord[];
  error: string | null;
  lastCheckedAt: string | null;
  verifiedAt: string | null;
  createdAt: string;
};

const demoDomains = new Map<string, DomainView>();

@Injectable()
export class DomainService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(PublicationService) private readonly publication: PublicationService,
  ) {}

  private get token(): string {
    const token = process.env.VERCEL_TOKEN;
    if (!token) {
      throw new ServiceUnavailableException(
        'Custom domain automation is not configured for this environment',
      );
    }
    return token;
  }

  private get projectId(): string {
    const projectId = process.env.VERCEL_PUBLIC_PROJECT_ID;
    if (!projectId) {
      throw new ServiceUnavailableException('VERCEL_PUBLIC_PROJECT_ID is not configured');
    }
    return projectId;
  }

  private async vercel<T>(path: string, init?: RequestInit): Promise<T> {
    const teamId = process.env.VERCEL_TEAM_ID;
    const url = new URL(`https://api.vercel.com${path}`);
    if (teamId) url.searchParams.set('teamId', teamId);
    let response: Response;
    try {
      response = await fetch(url, {
        ...init,
        headers: {
          authorization: `Bearer ${this.token}`,
          'content-type': 'application/json',
          ...init?.headers,
        },
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new BadGatewayException('Vercel domain service is unavailable');
    }
    const payload = (await response.json().catch(() => ({}))) as {
      error?: { code?: string; message?: string };
    };
    if (!response.ok) {
      const message =
        payload.error?.code === 'forbidden'
          ? 'The domain is already claimed by another Vercel account'
          : payload.error?.message || 'Vercel rejected the domain operation';
      throw new BadGatewayException(message);
    }
    return payload as T;
  }

  private async addToVercel(hostname: string): Promise<VercelProjectDomain> {
    try {
      return await this.vercel<VercelProjectDomain>(
        `/v10/projects/${encodeURIComponent(this.projectId)}/domains`,
        { method: 'POST', body: JSON.stringify({ name: hostname }) },
      );
    } catch (error) {
      if (!(error instanceof BadGatewayException)) throw error;
      const existing = await this.vercel<VercelProjectDomain>(
        `/v9/projects/${encodeURIComponent(this.projectId)}/domains/${encodeURIComponent(hostname)}`,
      ).catch(() => null);
      if (existing) return existing;
      throw error;
    }
  }

  private async config(hostname: string): Promise<VercelDomainConfig> {
    return this.vercel<VercelDomainConfig>(`/v6/domains/${encodeURIComponent(hostname)}/config`);
  }

  private dnsRecords(domain: VercelProjectDomain, config: VercelDomainConfig): DnsRecord[] {
    const records: DnsRecord[] = [];
    if (domain.name === domain.apexName) {
      for (const value of config.recommendedIPv4?.[0]?.value ?? []) {
        records.push({ type: 'A', name: '@', value, purpose: 'routing' });
      }
    } else {
      const value = config.recommendedCNAME?.[0]?.value?.replace(/\.$/, '');
      if (value) {
        records.push({
          type: 'CNAME',
          name: domain.name.slice(0, -(domain.apexName.length + 1)),
          value,
          purpose: 'routing',
        });
      }
    }
    for (const challenge of domain.verification ?? []) {
      if (challenge.type === 'TXT' && challenge.domain && challenge.value) {
        records.push({
          type: 'TXT',
          name: challenge.domain,
          value: challenge.value,
          purpose: 'ownership',
        });
      }
    }
    return records;
  }

  private map(row: {
    id: string;
    hostname: string;
    status: string;
    isPrimary: boolean;
    dnsRecords: unknown;
    error: string | null;
    lastCheckedAt: Date | null;
    verifiedAt: Date | null;
    createdAt: Date;
  }): DomainView {
    return {
      id: row.id,
      hostname: row.hostname,
      status: row.status as DomainView['status'],
      isPrimary: row.isPrimary,
      verified: row.status === 'VERIFIED',
      dnsRecords: (row.dnsRecords as DnsRecord[] | null) ?? [],
      error: row.error,
      lastCheckedAt: row.lastCheckedAt?.toISOString() ?? null,
      verifiedAt: row.verifiedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async list(): Promise<DomainView[]> {
    if (!this.prisma.enabled) return [...demoDomains.values()];
    const publicationId = await this.publication.ensurePublicationId();
    const rows = await this.prisma.publicationDomain.findMany({
      where: { publicationId },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
    });
    return rows.map((row) => this.map(row));
  }

  async add(value: string): Promise<DomainView> {
    const hostname = normalizeHostname(value);
    if (!this.prisma.enabled) {
      const existing = demoDomains.get(hostname);
      if (existing) return existing;
      const now = new Date().toISOString();
      const record: DomainView = {
        id: `domain_${Date.now().toString(36)}`,
        hostname,
        status: 'PENDING',
        isPrimary: false,
        verified: false,
        dnsRecords: [
          {
            type: 'CNAME',
            name: hostname.split('.')[0] ?? hostname,
            value: 'cname.vercel-dns.com',
            purpose: 'routing',
          },
        ],
        error: null,
        lastCheckedAt: now,
        verifiedAt: null,
        createdAt: now,
      };
      demoDomains.set(hostname, record);
      return record;
    }

    const publicationId = await this.publication.ensurePublicationId();
    const duplicate = await this.prisma.publicationDomain.findUnique({ where: { hostname } });
    if (duplicate) {
      if (duplicate.publicationId !== publicationId) {
        throw new ConflictException('That hostname is already connected to another publication');
      }
      return this.map(duplicate);
    }

    const domain = await this.addToVercel(hostname);
    const config = await this.config(hostname);
    const now = new Date();
    const row = await this.prisma.publicationDomain.create({
      data: {
        publicationId,
        hostname,
        status: domain.verified ? 'VERIFIED' : 'PENDING',
        verification: (domain.verification ?? []) as Prisma.InputJsonValue,
        dnsRecords: this.dnsRecords(domain, config) as Prisma.InputJsonValue,
        lastCheckedAt: now,
        verifiedAt: domain.verified ? now : null,
      },
    });
    return this.map(row);
  }

  async verify(id: string): Promise<DomainView> {
    if (!this.prisma.enabled) {
      const domain = [...demoDomains.values()].find((candidate) => candidate.id === id);
      if (!domain) throw new NotFoundException('Domain not found');
      return domain;
    }
    const publicationId = await this.publication.ensurePublicationId();
    const existing = await this.prisma.publicationDomain.findFirst({
      where: { id, publicationId },
    });
    if (!existing) throw new NotFoundException('Domain not found');

    const domain = await this.vercel<VercelProjectDomain>(
      `/v9/projects/${encodeURIComponent(this.projectId)}/domains/${encodeURIComponent(existing.hostname)}/verify`,
      { method: 'POST' },
    );
    const config = await this.config(existing.hostname);
    const now = new Date();
    const row = await this.prisma.publicationDomain.update({
      where: { id },
      data: {
        status: domain.verified ? 'VERIFIED' : 'PENDING',
        verification: (domain.verification ?? []) as Prisma.InputJsonValue,
        dnsRecords: this.dnsRecords(domain, config) as Prisma.InputJsonValue,
        lastCheckedAt: now,
        verifiedAt: domain.verified ? (existing.verifiedAt ?? now) : null,
        error: domain.verified ? null : 'DNS verification is still pending',
      },
    });
    return this.map(row);
  }

  async remove(id: string): Promise<{ removed: true; hostname: string }> {
    if (!this.prisma.enabled) {
      const domain = [...demoDomains.values()].find((candidate) => candidate.id === id);
      if (!domain) throw new NotFoundException('Domain not found');
      demoDomains.delete(domain.hostname);
      return { removed: true, hostname: domain.hostname };
    }
    const publicationId = await this.publication.ensurePublicationId();
    const existing = await this.prisma.publicationDomain.findFirst({
      where: { id, publicationId },
    });
    if (!existing) throw new NotFoundException('Domain not found');
    if (existing.isPrimary) throw new ConflictException('The primary domain cannot be removed');
    await this.vercel(
      `/v9/projects/${encodeURIComponent(this.projectId)}/domains/${encodeURIComponent(existing.hostname)}`,
      { method: 'DELETE' },
    );
    await this.prisma.publicationDomain.delete({ where: { id } });
    return { removed: true, hostname: existing.hostname };
  }
}
