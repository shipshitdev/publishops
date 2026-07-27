import { afterEach, beforeEach, expect, test } from 'bun:test';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import type { DomainService } from './publication/domain.service';
import { McpController } from './publication/mcp.controller';
import { McpRequestDto } from './publication/publication.dto';
import type { PublicationService } from './publication/publication.service';

let previousDemoMode: string | undefined;

beforeEach(() => {
  previousDemoMode = process.env.DEMO_MODE;
  process.env.DEMO_MODE = 'true';
});

afterEach(() => {
  if (previousDemoMode === undefined) delete process.env.DEMO_MODE;
  else process.env.DEMO_MODE = previousDemoMode;
});

test('the production dependency graph boots in safe demo mode', async () => {
  const app = await NestFactory.create(AppModule, { logger: false });
  expect(app).toBeDefined();
  await app.close();
});

test('MCP request DTO metadata survives compilation for global validation', () => {
  const parameterTypes = Reflect.getMetadata(
    'design:paramtypes',
    McpController.prototype,
    'handle',
  ) as unknown[];
  expect(parameterTypes[0]).toBe(McpRequestDto);
});

test('MCP exposes only the PublishOps tool namespace', async () => {
  const controller = new McpController({} as PublicationService, {} as DomainService);
  const response = await controller.handle({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
  const result = response.result as { tools: Array<{ name: string }> };
  const names = result.tools.map((tool) => tool.name);

  expect(names).toEqual([
    'publishops_list_issues',
    'publishops_create_issue',
    'publishops_add_source',
    'publishops_add_revision',
    'publishops_request_approval',
    'publishops_publish_issue',
    'publishops_list_deliveries',
    'publishops_list_domains',
    'publishops_add_domain',
    'publishops_verify_domain',
  ]);
  expect(names.every((name) => !name.startsWith('relaypress_'))).toBe(true);
});
