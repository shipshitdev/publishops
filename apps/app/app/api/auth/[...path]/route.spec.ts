import assert from 'node:assert/strict';
import { POST } from './route';

const response = await POST(
  new Request('https://app.publishops.dev/api/auth/sign-up/email', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      name: 'Unprovisioned operator',
      email: 'operator@example.com',
      password: 'not-a-production-password',
    }),
  }),
  {
    params: Promise.resolve({ path: ['sign-up', 'email'] }),
  },
);

assert.equal(response.status, 403);
assert.deepEqual(await response.json(), {
  code: 'OPERATOR_SIGNUP_CLOSED',
  message: 'A paid PublishOps workspace is required before operator account creation.',
});
