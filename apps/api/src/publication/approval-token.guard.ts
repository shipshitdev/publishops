import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

@Injectable()
export class ApprovalTokenGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ headers: { authorization?: string } }>();
    const expected = process.env.RELAYPRESS_APPROVAL_TOKEN;
    if (!expected && process.env.DEMO_MODE !== 'false') return true;
    if (!expected) throw new UnauthorizedException('RELAYPRESS_APPROVAL_TOKEN is not configured');
    if (request.headers.authorization !== `Bearer ${expected}`) {
      throw new UnauthorizedException('A human approval credential is required');
    }
    return true;
  }
}
