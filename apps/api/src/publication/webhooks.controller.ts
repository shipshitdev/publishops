import {
  BadRequestException,
  Controller,
  Headers,
  Inject,
  Post,
  type RawBodyRequest,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { ProviderAdaptersService } from './provider-adapters.service';
import { PublicationService } from './publication.service';
import type { ResendDeliveryEvent } from './publication.types';

@Controller('webhooks')
export class WebhooksController {
  constructor(
    @Inject(PublicationService) private readonly publication: PublicationService,
    @Inject(ProviderAdaptersService) private readonly providers: ProviderAdaptersService,
  ) {}

  @Post('stripe')
  async stripe(
    @Req() request: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature?: string,
  ): Promise<{ received: true }> {
    if (!request.rawBody || !signature) {
      throw new BadRequestException('Missing Stripe signature or raw body');
    }
    try {
      const event = this.providers.verifyStripeWebhook(request.rawBody, signature);
      await this.publication.handleStripeEvent(event);
      return { received: true };
    } catch {
      throw new BadRequestException('Invalid Stripe webhook');
    }
  }

  @Post('resend')
  async resend(
    @Req() request: RawBodyRequest<Request>,
    @Headers('svix-id') id?: string,
    @Headers('svix-timestamp') timestamp?: string,
    @Headers('svix-signature') signature?: string,
  ): Promise<{ received: true }> {
    if (!request.rawBody || !id || !timestamp || !signature) {
      throw new BadRequestException('Missing Resend signature or raw body');
    }
    try {
      const event = this.providers.verifyResendWebhook(request.rawBody.toString('utf8'), {
        id,
        timestamp,
        signature,
      }) as ResendDeliveryEvent;
      await this.publication.handleResendEvent(id, event);
      return { received: true };
    } catch {
      throw new BadRequestException('Invalid Resend webhook');
    }
  }
}
