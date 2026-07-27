# syntax=docker/dockerfile:1.7

FROM oven/bun:1.3.14-alpine AS dependencies
WORKDIR /app

COPY package.json bun.lock turbo.json tsconfig.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/app/package.json apps/app/package.json
COPY apps/web/package.json apps/web/package.json
COPY apps/api/prisma.config.ts apps/api/prisma.config.ts
COPY apps/api/prisma apps/api/prisma
RUN bun install --frozen-lockfile --filter @relaypress/api

FROM dependencies AS build
COPY apps/api apps/api
RUN bun run --cwd apps/api build

FROM oven/bun:1.3.14-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production \
  PORT=3006 \
  NODE_EXTRA_CA_CERTS=/etc/ssl/certs/aws-rds-global-bundle.pem

LABEL org.opencontainers.image.source="https://github.com/shipshitdev/relaypress" \
  org.opencontainers.image.description="RelayPress agent-first publication API"

ADD --checksum=sha256:e5bb2084ccf45087bda1c9bffdea0eb15ee67f0b91646106e466714f9de3c7e3 \
  https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem \
  /etc/ssl/certs/aws-rds-global-bundle.pem
RUN chmod 0444 /etc/ssl/certs/aws-rds-global-bundle.pem

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/bun.lock ./bun.lock
COPY --from=build /app/apps/api/package.json ./apps/api/package.json
COPY --from=build /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/api/prisma ./apps/api/prisma
COPY --from=build /app/apps/api/prisma.config.ts ./apps/api/prisma.config.ts

USER bun
EXPOSE 3006
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD bun -e "fetch('http://127.0.0.1:' + (process.env.PORT || '3006') + '/health').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["bun", "apps/api/dist/main.js"]
