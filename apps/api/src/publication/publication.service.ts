import { createHash } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type Stripe from 'stripe';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { demoIssues } from './demo-state';
import { isPlatformHostname, requestHostname } from './domain-name';
import { ProviderAdaptersService } from './provider-adapters.service';
import type {
  ActorDto,
  AddSourceDto,
  CreateIssueDto,
  CreateRevisionDto,
  SubscribeDto,
} from './publication.dto';
import type { ContentBlock, IssueView, ResendDeliveryEvent } from './publication.types';

const PUBLICATION = {
  slug: 'publishops',
  name: 'PublishOps',
  description: 'Field notes for people building with agents.',
  domain: 'publishops.dev',
} as const;

type DemoIssue = IssueView & {
  sources: { id: string; title: string; url: string; publisher?: string }[];
};

@Injectable()
export class PublicationService {
  private readonly issues = new Map<string, DemoIssue>(
    demoIssues.map((issue) => [issue.id, { ...issue, blocks: [...issue.blocks], sources: [] }]),
  );
  private readonly subscribers = new Map<
    string,
    { email: string; name?: string; status: string; tier: string }
  >();
  private readonly releases = new Map<string, Record<string, unknown>>();

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ProviderAdaptersService) private readonly providers: ProviderAdaptersService,
  ) {}

  get mode(): 'demo' | 'production' {
    return this.prisma.enabled ? 'production' : 'demo';
  }

  async health(): Promise<Record<string, unknown>> {
    return {
      status: 'ok',
      product: 'publishops',
      mode: this.mode,
      providers: {
        resend: Boolean(process.env.RESEND_API_KEY),
        stripe: Boolean(process.env.STRIPE_SECRET_KEY),
        postgres: this.prisma.enabled,
        vercelDomains: Boolean(
          process.env.VERCEL_TOKEN &&
            process.env.VERCEL_TEAM_ID &&
            process.env.VERCEL_PUBLIC_PROJECT_ID,
        ),
      },
      safeSendGate: 'human-approval-required',
    };
  }

  async ensurePublicationId(): Promise<string> {
    const publication = await this.prisma.publication.upsert({
      where: { slug: PUBLICATION.slug },
      update: {
        name: PUBLICATION.name,
        description: PUBLICATION.description,
        domain: PUBLICATION.domain,
      },
      create: PUBLICATION,
    });
    await this.prisma.publicationDomain.upsert({
      where: { hostname: PUBLICATION.domain },
      update: {
        publicationId: publication.id,
        status: 'VERIFIED',
        isPrimary: true,
        error: null,
      },
      create: {
        publicationId: publication.id,
        hostname: PUBLICATION.domain,
        status: 'VERIFIED',
        isPrimary: true,
        verifiedAt: new Date(),
        lastCheckedAt: new Date(),
      },
    });
    return publication.id;
  }

  private async publicationIdForHostname(hostname?: string): Promise<string> {
    const normalized = requestHostname(hostname);
    if (!this.prisma.enabled || isPlatformHostname(normalized)) {
      return this.ensurePublicationId();
    }
    const domain = await this.prisma.publicationDomain.findFirst({
      where: { hostname: normalized, status: 'VERIFIED' },
      select: { publicationId: true },
    });
    if (!domain) throw new NotFoundException('Publication domain not found');
    return domain.publicationId;
  }

  private mapIssue(issue: {
    id: string;
    slug: string;
    title: string;
    subtitle: string | null;
    status: string;
    scheduledAt: Date | null;
    publishedAt: Date | null;
    updatedAt: Date;
    revisions: Array<{
      id: string;
      version: number;
      subject: string;
      previewText: string | null;
      blocks: unknown;
    }>;
    approvals: Array<{ status: string }>;
    _count: { sources: number };
  }): IssueView {
    const revision = issue.revisions[0];
    if (!revision) throw new ConflictException('Issue has no revision');
    return {
      id: issue.id,
      slug: issue.slug,
      title: issue.title,
      subtitle: issue.subtitle,
      status: issue.status as IssueView['status'],
      subject: revision.subject,
      previewText: revision.previewText,
      blocks: revision.blocks as ContentBlock[],
      version: revision.version,
      sourceCount: issue._count.sources,
      approvalStatus: (issue.approvals[0]?.status as IssueView['approvalStatus']) ?? null,
      scheduledAt: issue.scheduledAt?.toISOString() ?? null,
      publishedAt: issue.publishedAt?.toISOString() ?? null,
      updatedAt: issue.updatedAt.toISOString(),
    };
  }

  async listIssues(
    options: { publishedOnly?: boolean; query?: string; hostname?: string } = {},
  ): Promise<IssueView[]> {
    if (!this.prisma.enabled) {
      return [...this.issues.values()]
        .filter((issue) => !options.publishedOnly || issue.status === 'PUBLISHED')
        .filter((issue) => {
          if (!options.query) return true;
          const haystack = `${issue.title} ${issue.subtitle} ${issue.subject}`.toLowerCase();
          return haystack.includes(options.query.toLowerCase());
        })
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map(({ sources: _, ...issue }) => issue);
    }
    const publicationId = await this.publicationIdForHostname(options.hostname);
    const rows = await this.prisma.issue.findMany({
      where: {
        publicationId,
        status: options.publishedOnly ? 'PUBLISHED' : undefined,
        OR: options.query
          ? [
              { title: { contains: options.query, mode: 'insensitive' } },
              { subtitle: { contains: options.query, mode: 'insensitive' } },
            ]
          : undefined,
      },
      include: {
        revisions: { orderBy: { version: 'desc' }, take: 1 },
        approvals: { orderBy: { requestedAt: 'desc' }, take: 1 },
        _count: { select: { sources: true } },
      },
      orderBy: [{ publishedAt: 'desc' }, { updatedAt: 'desc' }],
    });
    return rows.map((row) => this.mapIssue(row));
  }

  async getIssue(idOrSlug: string, publishedOnly = false, hostname?: string): Promise<IssueView> {
    const issues = await this.listIssues({ publishedOnly, hostname });
    const issue = issues.find(
      (candidate) => candidate.id === idOrSlug || candidate.slug === idOrSlug,
    );
    if (!issue) throw new NotFoundException('Issue not found');
    return issue;
  }

  async createIssue(dto: CreateIssueDto): Promise<IssueView> {
    if (!this.prisma.enabled) {
      const id = `iss_${Date.now().toString(36)}`;
      const now = new Date().toISOString();
      const issue: DemoIssue = {
        id,
        slug: dto.slug,
        title: dto.title,
        subtitle: dto.subtitle ?? null,
        status: 'DRAFT',
        subject: dto.subject,
        previewText: dto.previewText ?? null,
        blocks: dto.blocks as ContentBlock[],
        version: 1,
        sourceCount: 0,
        approvalStatus: null,
        scheduledAt: null,
        publishedAt: null,
        updatedAt: now,
        sources: [],
      };
      this.issues.set(id, issue);
      const { sources: _, ...view } = issue;
      return view;
    }
    const publicationId = await this.ensurePublicationId();
    const issue = await this.prisma.issue.create({
      data: {
        publicationId,
        slug: dto.slug,
        title: dto.title,
        subtitle: dto.subtitle,
        revisions: {
          create: {
            version: 1,
            subject: dto.subject,
            previewText: dto.previewText,
            blocks: dto.blocks as Prisma.InputJsonValue,
            createdBy: dto.createdBy,
          },
        },
      },
      include: {
        revisions: { orderBy: { version: 'desc' }, take: 1 },
        approvals: { take: 1 },
        _count: { select: { sources: true } },
      },
    });
    await this.prisma.issue.update({
      where: { id: issue.id },
      data: { latestRevisionId: issue.revisions[0]?.id },
    });
    return this.mapIssue(issue);
  }

  async addRevision(issueId: string, dto: CreateRevisionDto): Promise<IssueView> {
    const current = await this.getIssue(issueId);
    if (current.status === 'PUBLISHED' || current.status === 'ARCHIVED') {
      throw new ConflictException('Published issues are immutable; create a new issue');
    }
    if (!this.prisma.enabled) {
      const issue = this.issues.get(current.id);
      if (!issue) throw new NotFoundException('Issue not found');
      Object.assign(issue, {
        subject: dto.subject,
        previewText: dto.previewText ?? null,
        blocks: dto.blocks as ContentBlock[],
        version: issue.version + 1,
        status: 'DRAFT',
        approvalStatus: null,
        updatedAt: new Date().toISOString(),
      });
      const { sources: _, ...view } = issue;
      return view;
    }
    const revision = await this.prisma.issueRevision.create({
      data: {
        issueId: current.id,
        version: current.version + 1,
        subject: dto.subject,
        previewText: dto.previewText,
        blocks: dto.blocks as Prisma.InputJsonValue,
        notes: dto.notes,
        createdBy: dto.createdBy,
      },
    });
    await this.prisma.issue.update({
      where: { id: current.id },
      data: { latestRevisionId: revision.id, status: 'DRAFT' },
    });
    return this.getIssue(current.id);
  }

  async addSource(issueId: string, dto: AddSourceDto): Promise<IssueView> {
    const current = await this.getIssue(issueId);
    if (!this.prisma.enabled) {
      const issue = this.issues.get(current.id);
      if (!issue) throw new NotFoundException('Issue not found');
      issue.sources.push({ id: `src_${Date.now().toString(36)}`, ...dto });
      issue.sourceCount = issue.sources.length;
      issue.updatedAt = new Date().toISOString();
      const { sources: _, ...view } = issue;
      return view;
    }
    await this.prisma.source.create({ data: { issueId: current.id, ...dto } });
    return this.getIssue(current.id);
  }

  async requestApproval(issueId: string, dto: ActorDto): Promise<IssueView> {
    const current = await this.getIssue(issueId);
    if (current.status !== 'DRAFT' && current.status !== 'IN_REVIEW') {
      throw new ConflictException('Only draft issues can enter review');
    }
    if (!this.prisma.enabled) {
      const issue = this.issues.get(current.id);
      if (!issue) throw new NotFoundException('Issue not found');
      issue.status = 'IN_REVIEW';
      issue.approvalStatus = 'PENDING';
      issue.updatedAt = new Date().toISOString();
      const { sources: _, ...view } = issue;
      return view;
    }
    if (current.status === 'IN_REVIEW' && current.approvalStatus === 'PENDING') {
      return current;
    }
    const revision = await this.prisma.issueRevision.findFirst({
      where: { issueId: current.id },
      orderBy: { version: 'desc' },
    });
    if (!revision) throw new ConflictException('Issue has no revision');
    await this.prisma.$transaction([
      this.prisma.approval.create({
        data: {
          issueId: current.id,
          revisionId: revision.id,
          requestedBy: dto.actor,
        },
      }),
      this.prisma.issue.update({ where: { id: current.id }, data: { status: 'IN_REVIEW' } }),
    ]);
    return this.getIssue(current.id);
  }

  async approve(issueId: string, dto: ActorDto): Promise<IssueView> {
    const current = await this.getIssue(issueId);
    if (current.status !== 'IN_REVIEW' || current.approvalStatus !== 'PENDING') {
      throw new ConflictException('Issue is not awaiting approval');
    }
    if (!this.prisma.enabled) {
      const issue = this.issues.get(current.id);
      if (!issue) throw new NotFoundException('Issue not found');
      issue.status = 'APPROVED';
      issue.approvalStatus = 'APPROVED';
      issue.updatedAt = new Date().toISOString();
      const { sources: _, ...view } = issue;
      return view;
    }
    const approval = await this.prisma.approval.findFirst({
      where: { issueId: current.id, status: 'PENDING' },
      orderBy: { requestedAt: 'desc' },
    });
    if (!approval) throw new ConflictException('No pending approval found');
    await this.prisma.$transaction([
      this.prisma.approval.update({
        where: { id: approval.id },
        data: { status: 'APPROVED', decidedBy: dto.actor, decidedAt: new Date() },
      }),
      this.prisma.issue.update({ where: { id: current.id }, data: { status: 'APPROVED' } }),
    ]);
    return this.getIssue(current.id);
  }

  async publish(
    issueId: string,
    actor: string,
    scheduledAt?: string,
  ): Promise<Record<string, unknown>> {
    const issue = await this.getIssue(issueId);
    const checksum = createHash('sha256')
      .update(`${issue.id}:${issue.version}:${issue.subject}:${JSON.stringify(issue.blocks)}`)
      .digest('hex');

    if (!this.prisma.enabled) {
      const existing = this.releases.get(checksum);
      if (existing) return { ...existing, idempotent: true };
    } else {
      const existing = await this.prisma.release.findUnique({ where: { checksum } });
      if (existing) return { idempotent: true, releaseId: existing.id, issue };
    }

    if (issue.status !== 'APPROVED') {
      throw new ConflictException('A recorded human approval is required before delivery');
    }
    if (!actor.trim()) throw new BadRequestException('actor is required');

    const delivery = await this.providers.deliver({
      issueId: issue.id,
      title: issue.title,
      subject: issue.subject,
      previewText: issue.previewText,
      blocks: issue.blocks,
      scheduledAt,
    });
    const nextStatus = scheduledAt ? 'SCHEDULED' : 'PUBLISHED';
    const now = new Date();

    if (!this.prisma.enabled) {
      const stored = this.issues.get(issue.id);
      if (!stored) throw new NotFoundException('Issue not found');
      stored.status = nextStatus;
      stored.scheduledAt = scheduledAt ?? null;
      stored.publishedAt = scheduledAt ? null : now.toISOString();
      stored.updatedAt = now.toISOString();
      const { sources: _, ...view } = stored;
      const result = {
        idempotent: false,
        releaseId: `rel_${checksum.slice(0, 16)}`,
        delivery,
        issue: view,
      };
      this.releases.set(checksum, result);
      return result;
    }

    const revision = await this.prisma.issueRevision.findFirst({
      where: { issueId: issue.id },
      orderBy: { version: 'desc' },
    });
    if (!revision) throw new ConflictException('Issue has no revision');
    const release = await this.prisma.release.create({
      data: {
        issueId: issue.id,
        revisionId: revision.id,
        checksum,
        resendBroadcastId: delivery.broadcastId,
        deliveries: {
          create: {
            providerDeliveryId: delivery.broadcastId,
            status: scheduledAt ? 'SCHEDULED' : 'SENT',
            scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
            sentAt: scheduledAt ? undefined : now,
          },
        },
      },
    });
    await this.prisma.issue.update({
      where: { id: issue.id },
      data: {
        status: nextStatus,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        publishedAt: scheduledAt ? null : now,
      },
    });
    return {
      idempotent: false,
      releaseId: release.id,
      delivery,
      issue: await this.getIssue(issue.id),
    };
  }

  async subscribe(dto: SubscribeDto, hostname?: string): Promise<Record<string, unknown>> {
    const email = dto.email.trim().toLowerCase();
    const resendContactId = await this.providers.syncContact({ email, name: dto.name });
    if (!this.prisma.enabled) {
      this.subscribers.set(email, { email, name: dto.name, status: 'ACTIVE', tier: 'FREE' });
      return { subscribed: true, email, mode: 'demo', resendContactId };
    }
    const publicationId = await this.publicationIdForHostname(hostname);
    const subscriber = await this.prisma.subscriber.upsert({
      where: { publicationId_email: { publicationId, email } },
      update: {
        name: dto.name,
        status: 'ACTIVE',
        consentAt: new Date(),
        consentSource: dto.consentSource,
        resendContactId,
      },
      create: {
        publicationId,
        email,
        name: dto.name,
        consentAt: new Date(),
        consentSource: dto.consentSource,
        resendContactId,
      },
    });
    return { subscribed: true, id: subscriber.id, email, mode: 'production' };
  }

  async overview(): Promise<Record<string, unknown>> {
    const issues = await this.listIssues();
    const published = issues.filter((issue) => issue.status === 'PUBLISHED').length;
    const pending = issues.filter((issue) => issue.approvalStatus === 'PENDING').length;
    if (!this.prisma.enabled) {
      return {
        mode: 'demo',
        issues: issues.length,
        published,
        pendingApprovals: pending,
        subscribers: 2847 + this.subscribers.size,
        paidSubscribers: 312,
        complimentarySubscribers: 0,
        latestIssues: issues.slice(0, 4),
      };
    }
    const publicationId = await this.ensurePublicationId();
    const [subscribers, paidSubscribers, complimentarySubscribers] = await Promise.all([
      this.prisma.subscriber.count({ where: { publicationId, status: 'ACTIVE' } }),
      this.prisma.subscriber.count({ where: { publicationId, status: 'ACTIVE', tier: 'PAID' } }),
      this.prisma.subscriber.count({
        where: { publicationId, status: 'ACTIVE', tier: 'COMPLIMENTARY' },
      }),
    ]);
    return {
      mode: 'production',
      issues: issues.length,
      published,
      pendingApprovals: pending,
      subscribers,
      paidSubscribers,
      complimentarySubscribers,
      latestIssues: issues.slice(0, 4),
    };
  }

  async listDeliveries(): Promise<unknown[]> {
    if (!this.prisma.enabled) {
      return [
        {
          id: 'del_demo_latest',
          releaseId: 'rel_demo_latest',
          issue: 'The agent-operated publication',
          provider: 'resend',
          status: 'DELIVERED',
          recipients: 2847,
          delivered: 2811,
          bounced: 9,
          complained: 1,
          sentAt: '2026-07-24T07:00:00.000Z',
        },
      ];
    }
    const deliveries = await this.prisma.delivery.findMany({
      include: { release: { include: { issue: { select: { title: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return deliveries.map((delivery) => ({
      id: delivery.id,
      releaseId: delivery.releaseId,
      issue: delivery.release.issue.title,
      provider: 'resend',
      status: delivery.status,
      recipients: delivery.recipientCount,
      delivered: delivery.deliveredCount,
      bounced: delivery.bouncedCount,
      complained: delivery.complainedCount,
      scheduledAt: delivery.scheduledAt?.toISOString() ?? null,
      sentAt: delivery.sentAt?.toISOString() ?? null,
    }));
  }

  async handleResendEvent(externalId: string, event: ResendDeliveryEvent): Promise<void> {
    if (!this.prisma.enabled) return;
    const alreadyProcessed = await this.prisma.webhookEvent.findUnique({
      where: { provider_externalId: { provider: 'resend', externalId } },
    });
    if (alreadyProcessed) return;
    const email = event.data?.to?.[0]?.toLowerCase();
    const status =
      event.type === 'email.bounced'
        ? 'BOUNCED'
        : event.type === 'email.complained'
          ? 'COMPLAINED'
          : event.type === 'email.suppressed'
            ? 'SUPPRESSED'
            : null;
    if (email && status) {
      await this.prisma.subscriber.updateMany({ where: { email }, data: { status } });
    }
    await this.prisma.webhookEvent.create({
      data: {
        provider: 'resend',
        externalId,
        type: event.type,
        payload: event as Prisma.InputJsonValue,
      },
    });
  }

  async handleStripeEvent(event: Stripe.Event): Promise<void> {
    if (!this.prisma.enabled) return;
    const alreadyProcessed = await this.prisma.webhookEvent.findUnique({
      where: { provider_externalId: { provider: 'stripe', externalId: event.id } },
    });
    if (alreadyProcessed) return;
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const email = session.customer_details?.email?.toLowerCase();
      if (email) {
        const publicationId = await this.ensurePublicationId();
        await this.prisma.subscriber.upsert({
          where: { publicationId_email: { publicationId, email } },
          update: {
            tier: 'PAID',
            status: 'ACTIVE',
            stripeCustomerId: typeof session.customer === 'string' ? session.customer : undefined,
            stripeSubscriptionId:
              typeof session.subscription === 'string' ? session.subscription : undefined,
          },
          create: {
            publicationId,
            email,
            tier: 'PAID',
            status: 'ACTIVE',
            consentAt: new Date(),
            consentSource: 'stripe-checkout',
            stripeCustomerId: typeof session.customer === 'string' ? session.customer : undefined,
            stripeSubscriptionId:
              typeof session.subscription === 'string' ? session.subscription : undefined,
          },
        });
      }
    }
    if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object as Stripe.Subscription;
      const subscriber = await this.prisma.subscriber.findUnique({
        where: { stripeSubscriptionId: subscription.id },
      });
      if (subscriber) {
        await this.prisma.subscriber.update({
          where: { id: subscriber.id },
          data: {
            tier: subscriber.complimentaryGrantedAt ? 'COMPLIMENTARY' : 'FREE',
            stripeSubscriptionId: null,
          },
        });
      }
    }
    await this.prisma.webhookEvent.create({
      data: {
        provider: 'stripe',
        externalId: event.id,
        type: event.type,
        payload: JSON.parse(JSON.stringify(event)) as Prisma.InputJsonValue,
      },
    });
  }
}
