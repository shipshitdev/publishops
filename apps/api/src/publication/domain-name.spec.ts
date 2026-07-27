import { describe, expect, test } from 'bun:test';
import { BadRequestException } from '@nestjs/common';
import { isPlatformHostname, normalizeHostname, requestHostname } from './domain-name';

describe('publication domain names', () => {
  test('normalizes a customer-owned hostname', () => {
    expect(normalizeHostname('  News.Example.com. ')).toBe('news.example.com');
  });

  test('rejects platform, wildcard, URL, and local hostnames', () => {
    for (const hostname of [
      'publishops.dev',
      'app.publishops.dev',
      '*.example.com',
      'https://example.com',
      'localhost',
      'preview.vercel.app',
    ]) {
      expect(() => normalizeHostname(hostname)).toThrow(BadRequestException);
    }
  });

  test('extracts a forwarded request hostname without its port', () => {
    expect(requestHostname('News.Example.com:443, proxy.internal')).toBe('news.example.com');
    expect(isPlatformHostname('publishops.dev')).toBe(true);
    expect(isPlatformHostname('customer.example.com')).toBe(false);
  });
});
