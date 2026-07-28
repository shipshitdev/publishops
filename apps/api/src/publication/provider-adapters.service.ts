import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { Resend } from 'resend';
import Stripe from 'stripe';
import type { ContentBlock, DeliveryResult } from './publication.types';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function renderBlocks(blocks: ContentBlock[]): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case 'heading':
          return `<h${block.level} style="font-family:Georgia,serif;line-height:1.15;margin:32px 0 12px">${escapeHtml(block.text)}</h${block.level}>`;
        case 'paragraph':
          return `<p style="font-size:17px;line-height:1.7;margin:0 0 20px">${escapeHtml(block.text)}</p>`;
        case 'quote':
          return `<blockquote style="border-left:3px solid #ef4f32;margin:28px 0;padding:4px 0 4px 20px;font-family:Georgia,serif;font-size:22px;line-height:1.45">${escapeHtml(block.text)}${block.attribution ? `<footer style="font-family:Arial,sans-serif;font-size:12px;margin-top:10px;color:#666">— ${escapeHtml(block.attribution)}</footer>` : ''}</blockquote>`;
        case 'link':
          return `<p style="margin:0 0 20px"><a href="${escapeHtml(block.url)}" style="color:#d83b20;font-weight:700">${escapeHtml(block.title)}</a>${block.summary ? `<br><span style="color:#555">${escapeHtml(block.summary)}</span>` : ''}</p>`;
        case 'divider':
          return '<hr style="border:0;border-top:1px solid #ddd;margin:32px 0">';
        case 'paywall':
          return '<div style="border-top:1px solid #ddd;border-bottom:1px solid #ddd;margin:32px 0;padding:18px 0;font-size:13px;color:#555">Paid member edition continues below.</div>';
        default:
          return '';
      }
    })
    .join('');
}

@Injectable()
export class ProviderAdaptersService {
  private readonly resend = process.env.RESEND_API_KEY
    ? new Resend(process.env.RESEND_API_KEY)
    : null;
  private readonly stripe = process.env.STRIPE_SECRET_KEY
    ? new Stripe(process.env.STRIPE_SECRET_KEY)
    : null;

  get demoMode(): boolean {
    return process.env.DEMO_MODE === 'true' || (!this.resend && !this.stripe);
  }

  async syncContact(input: { email: string; name?: string }): Promise<string | null> {
    if (!this.resend) {
      if (process.env.DEMO_MODE === 'false') {
        throw new ServiceUnavailableException('RESEND_API_KEY is not configured');
      }
      return null;
    }
    const [firstName, ...lastNameParts] = (input.name ?? '').trim().split(/\s+/);
    const existing = await this.resend.contacts.get({ email: input.email });
    if (existing.data) {
      const updated = await this.resend.contacts.update({
        email: input.email,
        firstName: firstName || null,
        lastName: lastNameParts.join(' ') || null,
        unsubscribed: false,
      });
      if (updated.error) {
        throw new ServiceUnavailableException(
          `Resend contact sync failed: ${updated.error.message}`,
        );
      }
      if (process.env.RESEND_SEGMENT_ID) {
        const segments = await this.resend.contacts.segments.list({ email: input.email });
        if (segments.error) {
          throw new ServiceUnavailableException(
            `Resend contact sync failed: ${segments.error.message}`,
          );
        }
        const isAttached = segments.data?.data.some(
          (segment) => segment.id === process.env.RESEND_SEGMENT_ID,
        );
        if (!isAttached) {
          const attached = await this.resend.contacts.segments.add({
            email: input.email,
            segmentId: process.env.RESEND_SEGMENT_ID,
          });
          if (attached.error) {
            throw new ServiceUnavailableException(
              `Resend contact sync failed: ${attached.error.message}`,
            );
          }
        }
      }
      return updated.data?.id ?? existing.data.id;
    }
    if (existing.error?.statusCode !== 404) {
      throw new ServiceUnavailableException(
        `Resend contact sync failed: ${existing.error.message}`,
      );
    }
    const created = await this.resend.contacts.create({
      email: input.email,
      firstName: firstName || undefined,
      lastName: lastNameParts.join(' ') || undefined,
      unsubscribed: false,
      segments: process.env.RESEND_SEGMENT_ID ? [{ id: process.env.RESEND_SEGMENT_ID }] : undefined,
    });
    if (created.error) {
      throw new ServiceUnavailableException(`Resend contact sync failed: ${created.error.message}`);
    }
    return created.data?.id ?? null;
  }

  async sendGiftInvitation(input: {
    invitationId: string;
    email: string;
    name?: string;
    message?: string;
    claimUrl: string;
    giftedBy: string;
  }): Promise<string | null> {
    if (!this.resend) {
      if (process.env.DEMO_MODE === 'false') {
        throw new ServiceUnavailableException('RESEND_API_KEY is not configured');
      }
      return null;
    }
    if (!process.env.RESEND_FROM) {
      throw new ServiceUnavailableException('RESEND_FROM is required');
    }
    const greeting = input.name ? `Hi ${escapeHtml(input.name)},` : 'Hi,';
    const personalMessage = input.message
      ? `<blockquote style="border-left:3px solid #c63a1f;margin:28px 0;padding:4px 0 4px 18px;font-family:Georgia,serif;font-size:20px;line-height:1.5">${escapeHtml(input.message)}</blockquote>`
      : '';
    const html = `
      <main style="font-family:Arial,sans-serif;color:#191815;max-width:620px;margin:0 auto;padding:44px 24px">
        <div style="font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#c63a1f;margin-bottom:32px">PublishOps / Founding Reader</div>
        <p style="font-size:16px;line-height:1.7;margin:0 0 20px">${greeting}</p>
        <h1 style="font-family:Georgia,serif;font-size:46px;line-height:1.02;letter-spacing:-.035em;margin:0 0 24px">Vincent is giving you a lifetime membership.</h1>
        <p style="font-size:17px;line-height:1.7;color:#504d46;margin:0 0 20px">PublishOps normally costs €12 per month. Your Founding Reader membership is complimentary for life—no card, checkout, or renewal.</p>
        ${personalMessage}
        <a href="${escapeHtml(input.claimUrl)}" style="display:inline-block;background:#c63a1f;color:#fffaf2;text-decoration:none;padding:15px 20px;font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">Accept the gift</a>
        <p style="font-size:12px;line-height:1.7;color:#7d786e;margin:26px 0 0">The invitation expires in 30 days. Membership does not.</p>
        <footer style="border-top:1px solid #ded6c6;margin-top:40px;padding-top:20px;font-size:12px;line-height:1.7;color:#7d786e">Sent personally by ${escapeHtml(input.giftedBy)} through PublishOps. You will only join the newsletter after accepting.</footer>
      </main>`;
    const { data, error } = await this.resend.emails.send(
      {
        from: process.env.RESEND_FROM,
        to: input.email,
        subject: 'A lifetime PublishOps membership, from Vincent',
        html,
      },
      { idempotencyKey: `publishops-gift-${input.invitationId}` },
    );
    if (error) {
      throw new ServiceUnavailableException(`Gift invitation failed: ${error.message}`);
    }
    return data?.id ?? null;
  }

  async deliver(input: {
    issueId: string;
    title: string;
    subject: string;
    previewText: string | null;
    blocks: ContentBlock[];
    scheduledAt?: string;
  }): Promise<DeliveryResult> {
    if (!this.resend) {
      if (process.env.DEMO_MODE === 'false') {
        throw new ServiceUnavailableException('RESEND_API_KEY is not configured');
      }
      return {
        provider: 'demo',
        broadcastId: `demo_broadcast_${input.issueId}`,
        scheduledAt: input.scheduledAt ?? null,
      };
    }
    if (!process.env.RESEND_SEGMENT_ID || !process.env.RESEND_FROM) {
      throw new ServiceUnavailableException('RESEND_SEGMENT_ID and RESEND_FROM are required');
    }
    const html = `
      <div style="display:none;max-height:0;overflow:hidden">${escapeHtml(input.previewText ?? input.title)}</div>
      <main style="font-family:Arial,sans-serif;color:#171717;max-width:620px;margin:0 auto;padding:40px 24px">
        <div style="font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#ef4f32;margin-bottom:32px">PublishOps</div>
        <h1 style="font-family:Georgia,serif;font-size:42px;line-height:1.05;letter-spacing:-.03em;margin:0 0 28px">${escapeHtml(input.title)}</h1>
        ${renderBlocks(input.blocks)}
        <footer style="border-top:1px solid #ddd;margin-top:40px;padding-top:20px;font-size:12px;color:#666">
          You are receiving this because you subscribed to PublishOps.
          <a href="{{{RESEND_UNSUBSCRIBE_URL}}}" style="color:#555">Unsubscribe</a>
        </footer>
      </main>`;
    const { data, error } = await this.resend.broadcasts.create({
      segmentId: process.env.RESEND_SEGMENT_ID,
      from: process.env.RESEND_FROM,
      subject: input.subject,
      name: `${input.issueId}: ${input.title}`,
      html,
      send: true,
      scheduledAt: input.scheduledAt,
    });
    if (error) throw new ServiceUnavailableException(`Resend broadcast failed: ${error.message}`);
    if (!data?.id) throw new ServiceUnavailableException('Resend returned no broadcast id');
    return {
      provider: 'resend',
      broadcastId: data.id,
      scheduledAt: input.scheduledAt ?? null,
    };
  }

  async createCheckout(email: string): Promise<{ url: string; demo: boolean }> {
    if (!this.stripe) {
      if (process.env.DEMO_MODE === 'false') {
        throw new ServiceUnavailableException('STRIPE_SECRET_KEY is not configured');
      }
      return {
        url: `${process.env.PUBLIC_WEB_URL ?? 'http://localhost:3000'}/subscribe?demo=success`,
        demo: true,
      };
    }
    if (!process.env.STRIPE_PRICE_ID) {
      throw new ServiceUnavailableException('STRIPE_PRICE_ID is not configured');
    }
    const publicUrl = process.env.PUBLIC_WEB_URL ?? 'http://localhost:3000';
    const session = await this.stripe.checkout.sessions.create({
      mode: 'subscription',
      customer_email: email,
      line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
      allow_promotion_codes: true,
      automatic_tax: { enabled: true },
      success_url: `${publicUrl}/subscribe?status=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${publicUrl}/subscribe?status=cancelled`,
      metadata: { publication: 'publishops' },
      subscription_data: { metadata: { publication: 'publishops' } },
    });
    if (!session.url) throw new ServiceUnavailableException('Stripe returned no Checkout URL');
    return { url: session.url, demo: false };
  }

  async createPortal(stripeCustomerId: string): Promise<{ url: string; demo: boolean }> {
    if (!this.stripe) {
      if (process.env.DEMO_MODE === 'false') {
        throw new ServiceUnavailableException('STRIPE_SECRET_KEY is not configured');
      }
      return {
        url: `${process.env.PUBLIC_WEB_URL ?? 'http://localhost:3000'}/account?demo=portal`,
        demo: true,
      };
    }
    const session = await this.stripe.billingPortal.sessions.create({
      customer: stripeCustomerId,
      return_url: `${process.env.PUBLIC_WEB_URL ?? 'http://localhost:3000'}/account`,
    });
    return { url: session.url, demo: false };
  }

  verifyStripeWebhook(payload: Buffer, signature: string): Stripe.Event {
    if (!this.stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
      throw new ServiceUnavailableException('Stripe webhook verification is not configured');
    }
    return this.stripe.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  }

  verifyResendWebhook(
    payload: string,
    headers: { id: string; timestamp: string; signature: string },
  ): unknown {
    if (!this.resend || !process.env.RESEND_WEBHOOK_SECRET) {
      throw new ServiceUnavailableException('Resend webhook verification is not configured');
    }
    return this.resend.webhooks.verify({
      payload,
      headers,
      webhookSecret: process.env.RESEND_WEBHOOK_SECRET,
    });
  }
}
