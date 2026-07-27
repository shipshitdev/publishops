'use client';

import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient();

export const { requestPasswordReset, resetPassword, signIn, signOut, signUp, useSession } =
  authClient;
