import { Body, Controller, Inject, Post, UseGuards } from '@nestjs/common';
import { type ClassConstructor, plainToInstance } from 'class-transformer';
import { validateOrReject } from 'class-validator';
import { AgentTokenGuard } from './agent-token.guard';
import { DomainService } from './domain.service';
// biome-ignore lint/style/useImportType: Nest reads McpRequestDto from emitted runtime metadata.
import {
  ActorDto,
  AddDomainDto,
  AddSourceDto,
  CreateIssueDto,
  CreateRevisionDto,
  McpRequestDto,
  ScheduleDto,
} from './publication.dto';
import { PublicationService } from './publication.service';

const tools = [
  {
    name: 'publishops_list_issues',
    description: 'List publication issues and their editorial workflow state.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string' } },
      additionalProperties: false,
    },
  },
  {
    name: 'publishops_create_issue',
    description: 'Create a structured issue draft. This never sends email.',
    inputSchema: {
      type: 'object',
      required: ['title', 'slug', 'subject', 'blocks', 'createdBy'],
      properties: {
        title: { type: 'string' },
        slug: { type: 'string' },
        subtitle: { type: 'string' },
        subject: { type: 'string' },
        previewText: { type: 'string' },
        blocks: { type: 'array', items: { type: 'object' } },
        createdBy: { type: 'string' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'publishops_add_source',
    description: 'Attach a source URL and provenance metadata to an issue.',
    inputSchema: {
      type: 'object',
      required: ['issueId', 'title', 'url'],
      properties: {
        issueId: { type: 'string' },
        title: { type: 'string' },
        url: { type: 'string', format: 'uri' },
        publisher: { type: 'string' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'publishops_add_revision',
    description: 'Create a new immutable revision for an unpublished issue.',
    inputSchema: {
      type: 'object',
      required: ['issueId', 'subject', 'blocks', 'createdBy'],
      properties: {
        issueId: { type: 'string' },
        subject: { type: 'string' },
        previewText: { type: 'string' },
        blocks: { type: 'array', items: { type: 'object' } },
        notes: { type: 'string' },
        createdBy: { type: 'string' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'publishops_request_approval',
    description: 'Move a draft into human review. Does not approve or send it.',
    inputSchema: {
      type: 'object',
      required: ['issueId', 'actor'],
      properties: { issueId: { type: 'string' }, actor: { type: 'string' } },
      additionalProperties: false,
    },
  },
  {
    name: 'publishops_publish_issue',
    description:
      'Publish an approved issue to the web and Resend. Fails without recorded human approval.',
    inputSchema: {
      type: 'object',
      required: ['issueId', 'actor'],
      properties: {
        issueId: { type: 'string' },
        actor: { type: 'string' },
        scheduledAt: { type: 'string', format: 'date-time' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'publishops_list_deliveries',
    description: 'Inspect recent Resend delivery state and suppression counts.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'publishops_list_domains',
    description: 'List publication hostnames, DNS instructions, and verification state.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'publishops_add_domain',
    description:
      'Attach a customer-owned hostname and return the exact DNS records required by Vercel.',
    inputSchema: {
      type: 'object',
      required: ['hostname'],
      properties: { hostname: { type: 'string', format: 'hostname' } },
      additionalProperties: false,
    },
  },
  {
    name: 'publishops_verify_domain',
    description: 'Re-check DNS ownership and routing for an attached publication hostname.',
    inputSchema: {
      type: 'object',
      required: ['domainId'],
      properties: { domainId: { type: 'string' } },
      additionalProperties: false,
    },
  },
] as const;

type JsonRpcResponse = {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string };
};

@Controller('mcp')
@UseGuards(AgentTokenGuard)
export class McpController {
  constructor(
    @Inject(PublicationService) private readonly publication: PublicationService,
    @Inject(DomainService) private readonly domains: DomainService,
  ) {}

  @Post()
  async handle(@Body() request: McpRequestDto): Promise<JsonRpcResponse> {
    const id = request.id ?? null;
    if (request.method === 'initialize') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2025-06-18',
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: 'publishops', version: '0.1.0' },
        },
      };
    }
    if (request.method === 'tools/list') {
      return { jsonrpc: '2.0', id, result: { tools } };
    }
    if (request.method !== 'tools/call' || !request.params?.name) {
      return { jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found' } };
    }
    try {
      const args = request.params.arguments ?? {};
      const result = await this.callTool(request.params.name, args);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(result) }],
          structuredContent: result,
          isError: false,
        },
      };
    } catch (error) {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: error instanceof Error ? error.message : 'Tool failed' }],
          isError: true,
        },
      };
    }
  }

  private async validated<T extends object>(
    type: ClassConstructor<T>,
    value: Record<string, unknown>,
  ): Promise<T> {
    const dto = plainToInstance(type, value);
    await validateOrReject(dto, { whitelist: true, forbidNonWhitelisted: true });
    return dto;
  }

  private requiredString(args: Record<string, unknown>, key: string): string {
    const value = args[key];
    if (typeof value !== 'string' || !value.trim()) throw new Error(`${key} is required`);
    return value;
  }

  private async callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
    switch (name) {
      case 'publishops_list_issues':
        return this.publication.listIssues({
          query: typeof args.query === 'string' ? args.query : undefined,
        });
      case 'publishops_create_issue':
        return this.publication.createIssue(await this.validated(CreateIssueDto, args));
      case 'publishops_add_source': {
        const { issueId, ...source } = args;
        return this.publication.addSource(
          this.requiredString(args, 'issueId'),
          await this.validated(AddSourceDto, source),
        );
      }
      case 'publishops_add_revision': {
        const { issueId, ...revision } = args;
        return this.publication.addRevision(
          this.requiredString(args, 'issueId'),
          await this.validated(CreateRevisionDto, revision),
        );
      }
      case 'publishops_request_approval': {
        const actor = await this.validated(ActorDto, { actor: args.actor });
        return this.publication.requestApproval(this.requiredString(args, 'issueId'), actor);
      }
      case 'publishops_publish_issue': {
        const actor = args.scheduledAt
          ? await this.validated(ScheduleDto, {
              actor: args.actor,
              scheduledAt: args.scheduledAt,
            })
          : await this.validated(ActorDto, { actor: args.actor });
        return this.publication.publish(
          this.requiredString(args, 'issueId'),
          actor.actor,
          typeof args.scheduledAt === 'string' ? args.scheduledAt : undefined,
        );
      }
      case 'publishops_list_deliveries':
        return this.publication.listDeliveries();
      case 'publishops_list_domains':
        return this.domains.list();
      case 'publishops_add_domain': {
        const domain = await this.validated(AddDomainDto, args);
        return this.domains.add(domain.hostname);
      }
      case 'publishops_verify_domain':
        return this.domains.verify(this.requiredString(args, 'domainId'));
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  }
}
