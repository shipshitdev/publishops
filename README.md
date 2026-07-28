# PublishOps

**The publication API for agents.**

PublishOps owns editorial state, audience consent, membership entitlements, approvals, and releases. Resend delivers marketing email. Stripe owns billing. Postgres remains canonical.

## Surfaces

- `apps/web` — public editorial publication, archive, issue reader, free signup, and member Checkout
- `apps/app` — private operator workspace for issues, approvals, delivery, and audit history
- `apps/api` — NestJS + Prisma API with REST, MCP, provider adapters, and signed webhooks

Live production:

- Publication: `https://publishops.dev`
- Operator: `https://app.publishops.dev`
- API: `https://api.publishops.dev`

## Safe demo

No credentials or network are required:

```bash
bun install
DEMO_MODE=true bun run dev:api
bun run dev:web
bun run dev:app
```

Demo URLs:

- Publication: `http://localhost:3000`
- Operator: `http://localhost:3001`
- API health: `http://localhost:3002/health`
- MCP endpoint: `POST http://localhost:3002/mcp`

Demo mode keeps mutable state in memory and never contacts Resend or Stripe.

## Production configuration

Copy the environment templates:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
cp apps/app/.env.example apps/app/.env.local
```

Configure:

| Key | Surface | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | API | Prisma 7 PostgreSQL connection |
| `PUBLISHOPS_AGENT_TOKEN` | API | Bearer token for agent mutations |
| `BETTER_AUTH_*` | API + operator server | Invite-only operator authentication |
| `VERCEL_TOKEN` | API | Server-only access token scoped to the frontend project team |
| `VERCEL_TEAM_ID` | API | Team that owns the public Vercel project |
| `VERCEL_PUBLIC_PROJECT_ID` | API | Public frontend project receiving publication domains |
| `RESEND_API_KEY` | API | Resend server credential |
| `RESEND_FROM` | API | Verified sender identity |
| `RESEND_SEGMENT_ID` | API | Target segment for Broadcasts |
| `RESEND_WEBHOOK_SECRET` | API | Svix signing secret |
| `STRIPE_SECRET_KEY` | API | Stripe server credential |
| `STRIPE_PRICE_ID` | API | Recurring member price |
| `STRIPE_WEBHOOK_SECRET` | API | Stripe endpoint signing secret |

Never expose provider secrets, agent credentials, or approval credentials through `NEXT_PUBLIC_*`.

When `DATABASE_URL` is present and provider credentials are omitted, Postgres
remains canonical while Resend and Stripe adapters stay in safe demo mode.

## Resend setup

1. Verify the sending domain in the shipshit.dev Resend account.
2. Create a PublishOps segment and set `RESEND_SEGMENT_ID`.
3. Set `RESEND_FROM` to a verified sender.
4. Register `POST /webhooks/resend` for delivered, bounced, complained, and suppressed events.
5. Store the returned signing secret as `RESEND_WEBHOOK_SECRET`.

Contacts are synchronized through the Contacts API. Releases are created through Resend Broadcasts only after a human-approved revision passes the server-side state gate. Bounces, complaints, and suppressions update canonical subscriber status.

## Stripe setup

1. Create the PublishOps member product and recurring Price in the shipshit.dev Stripe account.
2. Set its ID as `STRIPE_PRICE_ID`.
3. Register `POST /webhooks/stripe` for:
   - `checkout.session.completed`
   - `customer.subscription.deleted`
4. Store the endpoint signing secret as `STRIPE_WEBHOOK_SECRET`.
5. Enable Stripe Billing Portal for self-service subscription management.

Checkout uses Stripe-hosted subscription Checkout with automatic tax enabled. Webhook signatures are verified against the raw body and provider event IDs prevent replay processing.

## Agent API

Agent mutations require `Authorization: Bearer $PUBLISHOPS_AGENT_TOKEN` when production mode is enabled. Human approvals require an invite-only Better Auth operator session and are intentionally unavailable to MCP clients.

Published content does not require an API key. A server-rendered site such as
genfeed.ai should fetch the public JSON API and cache it at the edge:

```ts
const issues = await fetch('https://api.publishops.dev/v1/public/issues', {
  headers: { 'x-publication-host': 'publishops.dev' },
  next: { revalidate: 60 },
}).then((response) => response.json());

const issue = await fetch(
  `https://api.publishops.dev/v1/public/issues/${encodeURIComponent(slug)}`,
  {
    headers: { 'x-publication-host': 'publishops.dev' },
    next: { revalidate: 60 },
  },
).then((response) => response.json());
```

This keeps provider and agent credentials off the consumer site. Render syndicated
copies with `https://publishops.dev/issues/:slug` as their canonical URL unless the
custom domain is intended to become the article's primary home. Browser-side CORS
is deliberately restricted; integrations should fetch on the server.

Core operations:

```text
GET  /v1/public/issues
GET  /v1/public/issues/:slug
POST /v1/issues
POST /v1/issues/:id/revisions
POST /v1/issues/:id/sources
POST /v1/issues/:id/request-approval
POST /v1/issues/:id/approve
POST /v1/issues/:id/publish
POST /v1/issues/:id/schedule
GET  /v1/deliveries
GET  /v1/domains
POST /v1/domains
POST /v1/domains/:id/verify
DELETE /v1/domains/:id
GET  /v1/members
POST /v1/gifts
GET  /v1/public/gifts/:token
POST /v1/public/gifts/:token/claim
```

The agent-safe portion of the workflow is available at `POST /mcp` through:

- `publishops_list_issues`
- `publishops_create_issue`
- `publishops_add_revision`
- `publishops_add_source`
- `publishops_request_approval`
- `publishops_publish_issue`
- `publishops_list_deliveries`
- `publishops_list_domains`
- `publishops_add_domain`
- `publishops_verify_domain`

The MCP endpoint is stateless Streamable HTTP JSON-RPC. `publishops_publish_issue` fails unless the current revision has a recorded human approval through the operator surface.

## Database

```bash
bun run --cwd apps/api db:generate
bun run --cwd apps/api db:migrate
bun run --cwd apps/api db:deploy
```

The schema stores publications, verified publication domains, issues, immutable revisions, sources, approvals, releases, subscribers, complimentary gift invitations, deliveries, idempotency records, and webhook events.

## Founding Reader gifts

The operator can send a personal 30-day invitation for a complimentary lifetime
membership. The email presents the real €12 monthly member price, but requires no
card or Stripe Checkout. A recipient becomes an active subscriber only after
claiming the invitation and explicitly consenting to receive the newsletter.

Gift state is canonical in Postgres and separate from Stripe billing. If a gifted
reader later pays and then cancels, the Stripe webhook restores their
`COMPLIMENTARY` entitlement instead of downgrading them to `FREE`.

## Custom publication domains

Operators and agents can attach a customer-owned apex domain or subdomain. The API
adds the hostname to the public Vercel project, persists its publication mapping,
and returns Vercel's current A/CNAME and ownership-verification records. After DNS
is configured at the customer's registrar, `POST /v1/domains/:id/verify` activates
the mapping and Vercel provisions TLS. Domain removal requires a human operator
session; MCP clients cannot remove domains.

The public Next.js app forwards its incoming hostname to the AWS API for publication
resolution. The editorial API, database, authentication, Resend, and Stripe services
remain on AWS; Vercel only serves the frontend and manages its edge hostname/TLS.

## Verification

```bash
bun run typecheck
bun run lint
bun run test
bun run build
```

Focused smoke checks should prove:

- Unapproved publish returns HTTP `409`.
- Approved publish produces one release and duplicate retries return it idempotently.
- Invalid Stripe and Resend webhook signatures return HTTP `400`.
- Demo mode sends no external requests.

## Scope

The MVP deliberately excludes SMTP infrastructure, an ad network, referrals, autonomous sends, multi-tenant billing, and native mobile or desktop clients.

## Production infrastructure

The two Next.js frontends deploy to Vercel. The API intentionally does not.
It runs as a resource-limited, non-root Docker container on the existing
shared shipshit.dev EC2 host, behind the shared Caddy TLS proxy. Production state
lives in a dedicated PostgreSQL database and role on the encrypted private
`api-shipshit-dev` RDS instance. The API container is named
`api-publishops-dev`; the existing `relaypress` database, IAM, artifact, and SSM
identifiers remain stable internal infrastructure names.
