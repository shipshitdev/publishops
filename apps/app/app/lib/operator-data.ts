export type OperatorIssue = {
  id: string;
  title: string;
  subtitle: string;
  status: 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'SCHEDULED' | 'PUBLISHED';
  version: number;
  sources: number;
  updated: string;
  subject: string;
};

export const operatorIssues: OperatorIssue[] = [
  {
    id: 'iss_small_teams',
    title: 'Small teams, many agents',
    subtitle: 'The org chart is turning into an execution graph.',
    status: 'IN_REVIEW',
    version: 3,
    sources: 11,
    updated: '8m ago',
    subject: 'Your next teammate might be a permission boundary',
  },
  {
    id: 'iss_software_margin',
    title: 'Software margin after agents',
    subtitle: 'The new cost centre is judgment, not keystrokes.',
    status: 'DRAFT',
    version: 1,
    sources: 4,
    updated: '31m ago',
    subject: 'What happens to software margins when agents do the work?',
  },
  {
    id: 'iss_agent_publication',
    title: 'The agent-operated publication',
    subtitle: 'A field note on editorial software after the dashboard era.',
    status: 'PUBLISHED',
    version: 4,
    sources: 7,
    updated: '3d ago',
    subject: 'The publication stack is becoming an API',
  },
];

export const activity = [
  {
    actor: 'research-agent',
    action: 'attached 4 sources',
    target: 'Small teams, many agents',
    time: '08:42',
    tone: 'agent',
  },
  {
    actor: 'vincent',
    action: 'requested human review',
    target: 'Small teams, many agents',
    time: '08:38',
    tone: 'human',
  },
  {
    actor: 'editor-agent',
    action: 'created revision v3',
    target: 'Small teams, many agents',
    time: '08:33',
    tone: 'agent',
  },
  {
    actor: 'resend',
    action: 'delivered 2,811 / 2,847',
    target: 'The agent-operated publication',
    time: 'Fri',
    tone: 'provider',
  },
  {
    actor: 'stripe',
    action: 'activated 6 memberships',
    target: 'PublishOps member tier',
    time: 'Fri',
    tone: 'provider',
  },
] as const;
