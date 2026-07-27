import { afterEach, beforeEach, expect, test } from 'bun:test';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { McpController } from './publication/mcp.controller';
import { McpRequestDto } from './publication/publication.dto';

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
