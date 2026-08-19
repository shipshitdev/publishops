# AGENTS.md

## Cursor Cloud specific instructions

PublishOps is a Bun + Turborepo monorepo with three apps under `apps/`:

- `apps/web` — public editorial site (Next.js), dev port `3000`
- `apps/app` — operator workspace (Next.js), dev port `3001`
- `apps/api` — NestJS + Prisma API, dev port `3002`

Standard commands (`bun install`, `bun run lint|typecheck|test|build`, dev scripts,
DB tasks) are documented in `README.md` and the app `package.json` files; the CI
pipeline is `.github/workflows/ci.yml`. Only the non-obvious caveats are below.

### Toolchain

- The package manager is Bun `1.3.13` (pinned via `packageManager`). It is installed
  at `~/.bun/bin` and added to `PATH` in `~/.bashrc`, so interactive shells find `bun`
  automatically. The update script also self-heals: it reinstalls Bun if missing.
- `apps/api` generates the Prisma client automatically (`postinstall`/`predev`/`prebuild`
  run `prisma generate`), so no manual generate step is needed before dev/build.

### Demo mode (run everything with no secrets or database)

- `DEMO_MODE=true` makes the API keep all mutable state in memory and never contact
  Postgres, Resend, or Stripe. `DATABASE_URL` and all provider secrets can stay empty.
- Start the stack (each in its own long-running terminal):
  - API: `DEMO_MODE=true bun run dev:api`
  - App: `DEMO_MODE=true bun run dev:app`
  - Web: `bun run dev:web` (web itself has no `DEMO_MODE` flag)
- In demo mode the operator approval endpoints are intentionally open: the guard
  bypasses the Better Auth operator session whenever `DEMO_MODE !== 'false'`
  (`apps/api/src/publication/approval-token.guard.ts`). Do not assume real auth in demo.

### Local env files (required for the dev servers to talk to each other)

The frontends read the API URL from env files that are gitignored, so copy the
examples once per fresh checkout before starting the dev servers:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
cp apps/app/.env.example apps/app/.env.local
```

Without these, `apps/web` client-side subscribe/gift calls have no
`NEXT_PUBLIC_API_URL` and `apps/app` proxy routes have no `API_URL`.

### Core invariant to preserve

Publishing is gated on a recorded human approval. An agent `POST /v1/issues/:id/publish`
on an unapproved revision returns HTTP `409`; publishing an approved revision is
idempotent per `idempotency-key`. This is the product's central safety guarantee.
