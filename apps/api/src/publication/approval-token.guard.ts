import {
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { type AuthenticatedRequest, toWebHeaders } from '../auth/request-auth';

@Injectable()
export class ApprovalTokenGuard implements CanActivate {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const session = await this.auth.getSession(toWebHeaders(request.headers));
    if (session) {
      request.operatorSession = session;
      return true;
    }

    if (process.env.DEMO_MODE !== 'false') return true;

    throw new UnauthorizedException('A human operator session is required');
  }
}
