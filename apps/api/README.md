# PublishOps API

NestJS + Prisma + PostgreSQL backend. Listens on `http://localhost:3002`.

## Setup

```bash
cp apps/api/.env.example apps/api/.env
# edit DATABASE_URL to point at your Postgres instance

bun install
bun run --cwd apps/api db:generate
bun run --cwd apps/api db:migrate
bun run dev:api
```

## Database

Add a migration after editing `prisma/schema.prisma`:

```bash
bun run --cwd apps/api db:migrate
```

Regenerate the Prisma client only:

```bash
bun run --cwd apps/api db:generate
```

## Build

```bash
bun run --cwd apps/api build
```

Output goes to `apps/api/dist/`. Start with `bun run --cwd apps/api start`.

## Health Check

`GET /health` reports provider readiness, demo/production mode, and the active human-approval gate.

## Deploy

Production runs on the shared shipshit.dev EC2 host behind Caddy, with a
private PostgreSQL RDS database. The multi-stage Bun image runs as the non-root
`bun` user and verifies the RDS certificate chain.

Build the image:

```bash
docker build -f apps/api/Dockerfile -t api-publishops-dev .
```

The production workflow builds an immutable image, uploads it to the encrypted
PublishOps deployment bucket, and invokes the host deployment through AWS
Systems Manager. The host:

- renders `/etc/relaypress/production.env` from
  `/shipshit/production/relaypress/*` in SSM;
- serves Better Auth at `/api/auth/*`, backed by the same private RDS database;
- applies Prisma migrations to the `relaypress` logical database;
- health-checks a candidate container before cutover;
- swaps only the `api-publishops-dev` container and rolls it back if health fails;
- reloads the existing shared Caddy configuration without editing it.

The `api.publishops.dev -> api-publishops-dev:3006` route is host configuration.
`api.shipshit.dev` remains a temporary compatibility alias. The
canonical fragment is tracked at `deploy/aws/Caddyfile.fragment`, but application
deploys do not rewrite `/etc/caddy/Caddyfile`.

Do not bake secrets into the image or add the API as a Vercel project.

The operator proxies `/api/auth/*` to this API so Better Auth cookies remain
same-origin on the operator domain. Public operator signup is closed at that
frontend proxy, and the API retains `BETTER_AUTH_ALLOWED_EMAILS` as a second
boundary. Paid checkout must provision an isolated workspace before it can
create a new operator; newsletter membership never grants control-plane access.
Operator requests use the authenticated session, while agents continue to
authenticate directly with `PUBLISHOPS_AGENT_TOKEN`.
Verification and password-reset mail use `AUTH_EMAIL_FROM`; newsletter delivery
continues to use the separate `RESEND_FROM` identity.
Human approval endpoints accept operator sessions only; bearer agent credentials
cannot approve publication.
