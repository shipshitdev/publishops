import { Controller, Get, Inject } from '@nestjs/common';
import { PublicationService } from './publication/publication.service';

@Controller()
export class AppController {
  constructor(@Inject(PublicationService) private readonly publication: PublicationService) {}

  @Get()
  getStatus() {
    return {
      name: 'RelayPress API',
      description: 'The publication API for agents.',
      health: '/health',
      mcp: '/mcp',
      api: '/v1',
    };
  }

  @Get('health')
  getHealth() {
    return this.publication.health();
  }
}
