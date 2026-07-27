import { afterEach, describe, expect, mock, test } from 'bun:test';
import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { AuthService, OperatorSession } from '../auth/auth.service';
import type { AuthenticatedRequest } from '../auth/request-auth';
import { AgentTokenGuard } from './agent-token.guard';
import { ApprovalTokenGuard } from './approval-token.guard';

const originalAgentToken = process.env.RELAYPRESS_AGENT_TOKEN;
const originalDemoMode = process.env.DEMO_MODE;

const operatorSession: OperatorSession = {
  session: {
    id: 'session_1',
    userId: 'user_1',
    expiresAt: new Date('2030-01-01T00:00:00.000Z'),
  },
  user: {
    id: 'user_1',
    name: 'Vincent',
    email: 'vincent@shipshit.dev',
  },
};

function createRequest(authorization?: string): AuthenticatedRequest {
  // Guards consume only the Express headers/session surface represented here.
  return {
    headers: authorization ? { authorization } : {},
  } as unknown as AuthenticatedRequest;
}

function createContext(request: AuthenticatedRequest): ExecutionContext {
  // Nest's ExecutionContext is framework-owned; the guard only calls this HTTP slice.
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

function createAuthService(session: OperatorSession | null): AuthService {
  // A narrow AuthService substitute keeps these tests independent of Prisma and Resend.
  return {
    getSession: mock(async () => session),
  } as unknown as AuthService;
}

function restoreEnvironment(name: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

afterEach(() => {
  restoreEnvironment('RELAYPRESS_AGENT_TOKEN', originalAgentToken);
  restoreEnvironment('DEMO_MODE', originalDemoMode);
});

describe('AgentTokenGuard', () => {
  test('accepts a direct agent token without requesting an operator session', async () => {
    process.env.DEMO_MODE = 'false';
    process.env.RELAYPRESS_AGENT_TOKEN = 'agent-secret';
    const auth = createAuthService(null);
    const guard = new AgentTokenGuard(auth);

    await expect(
      guard.canActivate(createContext(createRequest('Bearer agent-secret'))),
    ).resolves.toBe(true);
    expect(auth.getSession).not.toHaveBeenCalled();
  });

  test('accepts and attaches a valid operator session', async () => {
    process.env.DEMO_MODE = 'false';
    process.env.RELAYPRESS_AGENT_TOKEN = 'agent-secret';
    const request = createRequest();
    const guard = new AgentTokenGuard(createAuthService(operatorSession));

    await expect(guard.canActivate(createContext(request))).resolves.toBe(true);
    expect(request.operatorSession).toEqual(operatorSession);
  });

  test('rejects a request without a valid agent token or operator session', async () => {
    process.env.DEMO_MODE = 'false';
    process.env.RELAYPRESS_AGENT_TOKEN = 'agent-secret';
    const guard = new AgentTokenGuard(createAuthService(null));

    await expect(guard.canActivate(createContext(createRequest()))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});

describe('ApprovalTokenGuard', () => {
  test('accepts and attaches a human operator session', async () => {
    process.env.DEMO_MODE = 'false';
    const request = createRequest();
    const guard = new ApprovalTokenGuard(createAuthService(operatorSession));

    await expect(guard.canActivate(createContext(request))).resolves.toBe(true);
    expect(request.operatorSession?.user.email).toBe('vincent@shipshit.dev');
  });

  test('rejects bearer credentials when no human operator session exists', async () => {
    process.env.DEMO_MODE = 'false';
    const guard = new ApprovalTokenGuard(createAuthService(null));

    await expect(
      guard.canActivate(createContext(createRequest('Bearer legacy-approval-secret'))),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
