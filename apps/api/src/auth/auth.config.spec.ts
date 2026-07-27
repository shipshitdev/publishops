import { expect, test } from 'bun:test';
import { isAllowedOperatorEmail, parseCommaSeparated, resolveTrustedOrigins } from './auth.config';

test('parses comma-separated auth configuration without empty entries', () => {
  expect(parseCommaSeparated(' one@example.com, ,two@example.com ')).toEqual([
    'one@example.com',
    'two@example.com',
  ]);
});

test('operator email allowlist is exact and case-insensitive', () => {
  const allowlist = 'vincent@shipshit.dev,editor@example.com';
  expect(isAllowedOperatorEmail('Vincent@ShipShit.dev', allowlist)).toBe(true);
  expect(isAllowedOperatorEmail('attacker@shipshit.dev', allowlist)).toBe(false);
});

test('production trusts only explicitly configured origins', () => {
  expect(resolveTrustedOrigins('https://app.example.com', 'production')).toEqual([
    'https://app.example.com',
  ]);
});

test('local development includes the operator origins', () => {
  expect(resolveTrustedOrigins(undefined, 'development')).toContain('http://localhost:3001');
});
