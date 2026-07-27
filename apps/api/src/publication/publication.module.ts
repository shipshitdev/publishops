import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AgentTokenGuard } from './agent-token.guard';
import { ApprovalTokenGuard } from './approval-token.guard';
import { McpController } from './mcp.controller';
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
    WebhooksController,
    McpController,
  ],
  providers: [PublicationService, ProviderAdaptersService, AgentTokenGuard, ApprovalTokenGuard],
  exports: [PublicationService],
})
export class PublicationModule {}
