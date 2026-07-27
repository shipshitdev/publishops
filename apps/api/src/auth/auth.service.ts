import { Inject, Injectable } from '@nestjs/common';
import { toNodeHandler } from 'better-auth/node';
import type { RequestHandler } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { createRelayPressAuth, type RelayPressAuth } from './auth.config';

export type OperatorSession = {
  session: {
    id: string;
    userId: string;
    expiresAt: Date;
  };
  user: {
    id: string;
    name: string;
    email: string;
  };
};

@Injectable()
export class AuthService {
  private readonly auth: RelayPressAuth | null;
  private readonly handler: RequestHandler | null;

  constructor(@Inject(PrismaService) prisma: PrismaService) {
    const isProduction = process.env.DEMO_MODE === 'false';
    const shouldEnable = process.env.BETTER_AUTH_ENABLED !== 'false' && prisma.enabled;

    if (
      isProduction &&
      (!process.env.BETTER_AUTH_SECRET ||
        !process.env.RESEND_API_KEY ||
        !process.env.AUTH_EMAIL_FROM)
    ) {
      throw new Error(
        'BETTER_AUTH_SECRET, RESEND_API_KEY, and AUTH_EMAIL_FROM are required in production',
      );
    }

    this.auth = shouldEnable ? createRelayPressAuth(prisma) : null;
    this.handler = this.auth ? (toNodeHandler(this.auth) as unknown as RequestHandler) : null;
  }

  get isEnabled(): boolean {
    return this.auth !== null;
  }

  get nodeHandler(): RequestHandler {
    if (!this.handler) {
      throw new Error('Better Auth handler requested while disabled');
    }
    return this.handler;
  }

  async getSession(headers: Headers): Promise<OperatorSession | null> {
    if (!this.auth) return null;
    const session = await this.auth.api.getSession({ headers });
    return session as OperatorSession | null;
  }
}
