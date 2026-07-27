# RelayPress API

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

The Dockerfile is multi-stage (`node:22-alpine`, non-root `node` user) and builds from the monorepo root.

Build the image:

```bash
docker build -f apps/api/Dockerfile -t relaypress-api .
```

### GCP Cloud Run

```bash
docker tag relaypress-api gcr.io/<PROJECT>/relaypress-api
docker push gcr.io/<PROJECT>/relaypress-api
gcloud run deploy relaypress-api \
  --image gcr.io/<PROJECT>/relaypress-api \
  --port 3002 \
  --set-env-vars DATABASE_URL=<connection-string>
```

Set every server-only key from `apps/api/.env.example` with Secret Manager. Do not bake secrets into the image.
