import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import { ProviderAdaptersService } from './provider-adapters.service';

const originalResendApiKey = process.env.RESEND_API_KEY;
const originalSegmentId = process.env.RESEND_SEGMENT_ID;

function restore(name: string, value: string | undefined): void {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

beforeEach(() => {
  delete process.env.RESEND_API_KEY;
  process.env.RESEND_SEGMENT_ID = 'segment_publishops';
});

afterEach(() => {
  restore('RESEND_API_KEY', originalResendApiKey);
  restore('RESEND_SEGMENT_ID', originalSegmentId);
});

describe('ProviderAdaptersService contact synchronization', () => {
  test('reactivates an existing contact and attaches the publication segment', async () => {
    const update = mock(async () => ({
      data: { id: 'contact_existing' },
      error: null,
    }));
    const add = mock(async () => ({ data: { id: 'contact_existing' }, error: null }));
    const resend = {
      contacts: {
        get: mock(async () => ({
          data: {
            id: 'contact_existing',
            email: 'reader@example.com',
            unsubscribed: true,
          },
          error: null,
        })),
        update,
        create: mock(async () => ({ data: null, error: null })),
        segments: {
          list: mock(async () => ({
            data: { data: [], has_more: false, object: 'list' },
            error: null,
          })),
          add,
        },
      },
    };
    const service = new ProviderAdaptersService();
    Object.defineProperty(service, 'resend', { value: resend });

    const id = await service.syncContact({ email: 'reader@example.com', name: 'Ada Lovelace' });

    expect(id).toBe('contact_existing');
    expect(update).toHaveBeenCalledWith({
      email: 'reader@example.com',
      firstName: 'Ada',
      lastName: 'Lovelace',
      unsubscribed: false,
    });
    expect(add).toHaveBeenCalledWith({
      email: 'reader@example.com',
      segmentId: 'segment_publishops',
    });
  });

  test('creates a new contact when Resend returns not found', async () => {
    const create = mock(async () => ({
      data: { id: 'contact_new' },
      error: null,
    }));
    const resend = {
      contacts: {
        get: mock(async () => ({
          data: null,
          error: { statusCode: 404, message: 'Contact not found' },
        })),
        create,
      },
    };
    const service = new ProviderAdaptersService();
    Object.defineProperty(service, 'resend', { value: resend });

    const id = await service.syncContact({ email: 'new@example.com' });

    expect(id).toBe('contact_new');
    expect(create).toHaveBeenCalledWith({
      email: 'new@example.com',
      firstName: undefined,
      lastName: undefined,
      unsubscribed: false,
      segments: [{ id: 'segment_publishops' }],
    });
  });
});
