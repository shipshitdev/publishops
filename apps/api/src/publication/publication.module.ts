import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AgentTokenGuard } from './agent-token.guard';
import { ApprovalTokenGuard } from './approval-token.guard';
import { DomainService } from './domain.service';
import { McpController } from './mcp.controller';
import {
  GiftMembershipController,
  OperatorMembershipController,
  PublicMembershipController,
} from './membership.controller';
import { MembershipService } from './membership.service';
import { ProviderAdaptersService } from './provider-adapters.service';
import {
  AgentPublicationController,
  ApprovalPublicationController,
  PublicPublicationController,
} from './publication.controller';
import { PublicationService } from './publication.service';
import { WebhooksController } from './webhooks.controller';

@Module({
  imports: [AuthModule],
  controllers: [
    PublicPublicationController,
    AgentPublicationController,
    ApprovalPublicationController,
    PublicMembershipController,
    OperatorMembershipController,
    GiftMembershipController,
    WebhooksController,
    McpController,
  ],
  providers: [
    PublicationService,
    DomainService,
    ProviderAdaptersService,
    MembershipService,
    AgentTokenGuard,
    ApprovalTokenGuard,
  ],
  exports: [PublicationService],
})
export class PublicationModule {}
