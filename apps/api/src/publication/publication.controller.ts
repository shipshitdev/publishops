import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Inject,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/request-auth';
import { AgentTokenGuard } from './agent-token.guard';
import { ApprovalTokenGuard } from './approval-token.guard';
import { DomainService } from './domain.service';
import { ProviderAdaptersService } from './provider-adapters.service';
// biome-ignore lint/style/useImportType: Nest reads DTO classes from emitted runtime metadata.
import {
  ActorDto,
  AddDomainDto,
  AddSourceDto,
  CheckoutDto,
  CreateIssueDto,
  CreateRevisionDto,
  PortalDto,
  ScheduleDto,
  SubscribeDto,
} from './publication.dto';
import { PublicationService } from './publication.service';

@Controller('v1/public')
export class PublicPublicationController {
  constructor(
    @Inject(PublicationService) private readonly publication: PublicationService,
    @Inject(ProviderAdaptersService) private readonly providers: ProviderAdaptersService,
  ) {}

  @Get('issues')
  listIssues(@Headers('x-publication-host') hostname?: string) {
    return this.publication.listIssues({ publishedOnly: true, hostname });
  }

  @Get('issues/:slug')
  getIssue(@Param('slug') slug: string, @Headers('x-publication-host') hostname?: string) {
    return this.publication.getIssue(slug, true, hostname);
  }

  @Post('subscribe')
  subscribe(@Body() dto: SubscribeDto, @Headers('x-publication-host') hostname?: string) {
    return this.publication.subscribe(dto, hostname);
  }

  @Post('billing/checkout')
  checkout(@Body() dto: CheckoutDto) {
    return this.providers.createCheckout(dto.email);
  }
}

@Controller('v1')
@UseGuards(AgentTokenGuard)
export class AgentPublicationController {
  constructor(
    @Inject(PublicationService) private readonly publication: PublicationService,
    @Inject(ProviderAdaptersService) private readonly providers: ProviderAdaptersService,
    @Inject(DomainService) private readonly domains: DomainService,
  ) {}

  @Get('overview')
  overview() {
    return this.publication.overview();
  }

  @Get('issues')
  listIssues(@Query('q') query?: string) {
    return this.publication.listIssues({ query });
  }

  @Get('issues/:id')
  getIssue(@Param('id') id: string) {
    return this.publication.getIssue(id);
  }

  @Get('deliveries')
  listDeliveries() {
    return this.publication.listDeliveries();
  }

  @Get('domains')
  listDomains() {
    return this.domains.list();
  }

  @Post('domains')
  addDomain(@Body() dto: AddDomainDto) {
    return this.domains.add(dto.hostname);
  }

  @Post('domains/:id/verify')
  verifyDomain(@Param('id') id: string) {
    return this.domains.verify(id);
  }

  @Post('issues')
  createIssue(@Body() dto: CreateIssueDto) {
    return this.publication.createIssue(dto);
  }

  @Post('issues/:id/revisions')
  addRevision(@Param('id') id: string, @Body() dto: CreateRevisionDto) {
    return this.publication.addRevision(id, dto);
  }

  @Post('issues/:id/sources')
  addSource(@Param('id') id: string, @Body() dto: AddSourceDto) {
    return this.publication.addSource(id, dto);
  }

  @Post('issues/:id/request-approval')
  requestApproval(@Param('id') id: string, @Body() dto: ActorDto) {
    return this.publication.requestApproval(id, dto);
  }

  @Post('issues/:id/publish')
  publish(
    @Param('id') id: string,
    @Body() dto: ActorDto,
    @Headers('idempotency-key') _idempotencyKey?: string,
  ) {
    return this.publication.publish(id, dto.actor);
  }

  @Post('issues/:id/schedule')
  schedule(
    @Param('id') id: string,
    @Body() dto: ScheduleDto,
    @Headers('idempotency-key') _idempotencyKey?: string,
  ) {
    return this.publication.publish(id, dto.actor, dto.scheduledAt);
  }

  @Post('billing/portal')
  portal(@Body() dto: PortalDto) {
    return this.providers.createPortal(dto.stripeCustomerId);
  }
}

@Controller('v1')
@UseGuards(ApprovalTokenGuard)
export class ApprovalPublicationController {
  constructor(
    @Inject(PublicationService) private readonly publication: PublicationService,
    @Inject(DomainService) private readonly domains: DomainService,
  ) {}

  @Post('issues/:id/approve')
  approve(@Param('id') id: string, @Body() dto: ActorDto, @Req() request: AuthenticatedRequest) {
    const actor = request.operatorSession?.user.email ?? dto.actor;
    return this.publication.approve(id, { actor });
  }

  @Delete('domains/:id')
  removeDomain(@Param('id') id: string) {
    return this.domains.remove(id);
  }
}
