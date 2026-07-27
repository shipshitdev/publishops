import type { ContentBlock, IssueView } from './publication.types';

const firstBlocks: ContentBlock[] = [
  {
    type: 'paragraph',
    text: 'Software used to wait for a person to click through a dashboard. The next generation exposes durable, permissioned operations that agents can discover and execute.',
  },
  { type: 'heading', level: 2, text: 'The control plane is the product' },
  {
    type: 'paragraph',
    text: 'Models will change. Delivery vendors will change. The durable asset is the structured record of what was researched, approved, released, and learned.',
  },
  {
    type: 'quote',
    text: 'Own the publication state. Rent the pipes.',
    attribution: 'PublishOps operating principle',
  },
  { type: 'paywall' },
  { type: 'heading', level: 2, text: 'What we are building next' },
  {
    type: 'paragraph',
    text: 'Issue-level provenance, approval policies, portable audience entitlements, and feedback loops that make every future edition more useful.',
  },
];

export const demoIssues: IssueView[] = [
  {
    id: 'iss_agent_publication',
    slug: 'the-agent-operated-publication',
    title: 'The agent-operated publication',
    subtitle: 'A field note on editorial software after the dashboard era.',
    status: 'PUBLISHED',
    subject: 'The publication stack is becoming an API',
    previewText: 'Why editorial state—not email delivery—is the durable layer.',
    blocks: firstBlocks,
    version: 4,
    sourceCount: 7,
    approvalStatus: 'APPROVED',
    scheduledAt: null,
    publishedAt: '2026-07-24T07:00:00.000Z',
    updatedAt: '2026-07-24T07:00:00.000Z',
  },
  {
    id: 'iss_small_teams',
    slug: 'small-teams-many-agents',
    title: 'Small teams, many agents',
    subtitle: 'The org chart is turning into an execution graph.',
    status: 'IN_REVIEW',
    subject: 'Your next teammate might be a permission boundary',
    previewText: 'How small companies are designing work for mixed human-agent teams.',
    blocks: [
      {
        type: 'paragraph',
        text: 'The useful unit of an agentic company is not a chatbot. It is a bounded responsibility with observable inputs, outputs, and escalation rules.',
      },
      { type: 'heading', level: 2, text: 'Workflows become products' },
      {
        type: 'paragraph',
        text: 'When execution is repeatable, the workflow itself becomes an asset that compounds.',
      },
    ],
    version: 3,
    sourceCount: 11,
    approvalStatus: 'PENDING',
    scheduledAt: null,
    publishedAt: null,
    updatedAt: '2026-07-27T06:42:00.000Z',
  },
  {
    id: 'iss_software_margin',
    slug: 'software-margin-after-agents',
    title: 'Software margin after agents',
    subtitle: 'The new cost centre is judgment, not keystrokes.',
    status: 'DRAFT',
    subject: 'What happens to software margins when agents do the work?',
    previewText: 'A working thesis on price, compute, and defensibility.',
    blocks: [
      {
        type: 'paragraph',
        text: 'Cheaper implementation does not eliminate software value. It moves value toward distribution, proprietary context, trust, and operational reliability.',
      },
    ],
    version: 1,
    sourceCount: 4,
    approvalStatus: null,
    scheduledAt: null,
    publishedAt: null,
    updatedAt: '2026-07-27T07:18:00.000Z',
  },
];
