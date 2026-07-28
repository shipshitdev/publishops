import { Body, Controller, Get, Inject, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/request-auth';
import { AgentTokenGuard } from './agent-token.guard';
import { ApprovalTokenGuard } from './approval-token.guard';
import { MembershipService } from './membership.service';
// biome-ignore lint/style/useImportType: Nest reads DTO classes from emitted runtime metadata.
import { CreateGiftInvitationDto } from './publication.dto';

@Controller('v1/public/gifts')
export class PublicMembershipController {
  constructor(@Inject(MembershipService) private readonly memberships: MembershipService) {}

  @Get(':token')
  getGift(@Param('token') token: string) {
    return this.memberships.getGift(token);
  }

  @Post(':token/claim')
  claim(@Param('token') token: string) {
    return this.memberships.claim(token);
  }
}

@Controller('v1/members')
@UseGuards(AgentTokenGuard)
export class OperatorMembershipController {
  constructor(@Inject(MembershipService) private readonly memberships: MembershipService) {}

  @Get()
  list() {
    return this.memberships.list();
  }
}

@Controller('v1/gifts')
@UseGuards(ApprovalTokenGuard)
export class GiftMembershipController {
  constructor(@Inject(MembershipService) private readonly memberships: MembershipService) {}

  @Post()
  invite(@Body() dto: CreateGiftInvitationDto, @Req() request: AuthenticatedRequest) {
    const giftedBy = request.operatorSession?.user.email ?? 'human operator';
    return this.memberships.invite(dto, giftedBy);
  }
}
