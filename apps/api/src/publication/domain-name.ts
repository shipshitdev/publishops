import { BadRequestException } from '@nestjs/common';

const RESERVED_HOSTNAMES = new Set(['api.shipshit.dev', 'app.publishops.dev', 'publishops.dev']);

export function normalizeHostname(value: string): string {
  const hostname = value.trim().toLowerCase().replace(/\.$/, '');
  if (
    !hostname ||
    hostname.length > 253 ||
    hostname.includes('://') ||
    hostname.includes('/') ||
    hostname.includes(':') ||
    hostname.startsWith('*.') ||
    hostname.endsWith('.vercel.app') ||
    hostname === 'localhost' ||
    RESERVED_HOSTNAMES.has(hostname)
  ) {
    throw new BadRequestException('Enter a customer-owned hostname such as newsletter.example.com');
  }

  const labels = hostname.split('.');
  if (
    labels.length < 2 ||
    labels.some(
      (label) => !label || label.length > 63 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label),
    )
  ) {
    throw new BadRequestException('Enter a valid fully-qualified hostname');
  }
  return hostname;
}

export function requestHostname(value?: string): string | undefined {
  if (!value) return undefined;
  const first = value.split(',')[0]?.trim().toLowerCase();
  if (!first) return undefined;
  return first.replace(/:\d+$/, '').replace(/\.$/, '');
}

export function isPlatformHostname(hostname?: string): boolean {
  return (
    !hostname ||
    hostname === 'publishops.dev' ||
    hostname === 'www.publishops.dev' ||
    hostname === 'localhost' ||
    hostname.endsWith('.vercel.app')
  );
}
