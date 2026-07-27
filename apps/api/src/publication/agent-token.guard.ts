import { timingSafeEqual } from 'node:crypto';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { type AuthenticatedRequest, toWebHeaders } from '../auth/request-auth';

@Injectable()
export class AgentTokenGuard implements CanActivate {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const expected = process.env.PUBLISHOPS_AGENT_TOKEN;
    if (!expected && process.env.DEMO_MODE !== 'false') return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const supplied = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
    if (expected) {
      const expectedBuffer = Buffer.from(expected);
      const suppliedBuffer = Buffer.from(supplied);
      if (
        expectedBuffer.length === suppliedBuffer.length &&
        timingSafeEqual(expectedBuffer, suppliedBuffer)
      ) {
        return true;
      }
    }

    const session = await this.auth.getSession(toWebHeaders(request.headers));
    if (session) {
      request.operatorSession = session;
      return true;
    }

    throw new UnauthorizedException('A valid operator session or agent token is required');
  }
}
