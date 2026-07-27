import { APIError, betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { createAuthMiddleware } from 'better-auth/api';
import { Resend } from 'resend';
import type { PrismaService } from '../prisma/prisma.service';

const DEFAULT_LOCAL_ORIGINS = ['http://localhost:3001', 'http://127.0.0.1:3001'] as const;

export function parseCommaSeparated(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function resolveTrustedOrigins(
  configured: string | undefined,
  nodeEnv: string | undefined,
): string[] {
  const origins = parseCommaSeparated(configured);
  if (nodeEnv === 'production') return origins;
  return Array.from(new Set([...origins, ...DEFAULT_LOCAL_ORIGINS]));
}

export function isAllowedOperatorEmail(email: string, configured: string | undefined): boolean {
  const normalized = email.trim().toLowerCase();
  return parseCommaSeparated(configured)
    .map((entry) => entry.toLowerCase())
    .includes(normalized);
}

async function sendAuthEmail(
  resend: Resend,
  message: {
    from: string;
    to: string;
    subject: string;
    text: string;
  },
): Promise<void> {
  const result = await resend.emails.send(message);
  if (result.error) {
    throw new Error('PublishOps could not send the authentication email');
  }
}

export function createPublishOpsAuth(prisma: PrismaService) {
  const baseURL = process.env.BETTER_AUTH_URL?.trim() || 'http://localhost:3001';
  const secret = process.env.BETTER_AUTH_SECRET;
  const resendApiKey = process.env.RESEND_API_KEY;
  const emailFrom = process.env.AUTH_EMAIL_FROM;
  if (!secret) {
    throw new Error('BETTER_AUTH_SECRET is required when Better Auth is enabled');
  }
  if (!resendApiKey || !emailFrom) {
    throw new Error('RESEND_API_KEY and AUTH_EMAIL_FROM are required when Better Auth is enabled');
  }
  const resend = new Resend(resendApiKey);

  return betterAuth({
    appName: 'PublishOps',
    baseURL,
    basePath: '/api/auth',
    secret,
    trustedOrigins: resolveTrustedOrigins(
      process.env.BETTER_AUTH_TRUSTED_ORIGINS,
      process.env.NODE_ENV,
    ),
    database: prismaAdapter(prisma, { provider: 'postgresql' }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ url, user }) => {
        await sendAuthEmail(resend, {
          from: emailFrom,
          to: user.email,
          subject: 'Reset your PublishOps operator password',
          text: `Reset your PublishOps operator password: ${url}`,
        });
      },
    },
    emailVerification: {
      autoSignInAfterVerification: true,
      sendOnSignIn: true,
      sendOnSignUp: true,
      sendVerificationEmail: async ({ url, user }) => {
        await sendAuthEmail(resend, {
          from: emailFrom,
          to: user.email,
          subject: 'Verify your PublishOps operator account',
          text: `Verify your PublishOps operator account: ${url}`,
        });
      },
    },
    hooks: {
      before: createAuthMiddleware(async (context) => {
        if (context.path !== '/sign-up/email') return;
        const email = typeof context.body?.email === 'string' ? context.body.email : '';
        if (!isAllowedOperatorEmail(email, process.env.BETTER_AUTH_ALLOWED_EMAILS)) {
          throw new APIError('FORBIDDEN', {
            message: 'This PublishOps workspace is invite-only.',
          });
        }
      }),
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 20,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    telemetry: {
      enabled: false,
    },
  });
}

export type PublishOpsAuth = ReturnType<typeof createPublishOpsAuth>;
