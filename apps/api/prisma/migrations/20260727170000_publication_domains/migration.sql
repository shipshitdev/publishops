CREATE TYPE "PublicationDomainStatus" AS ENUM ('PENDING', 'VERIFIED', 'ERROR');

CREATE TABLE "PublicationDomain" (
    "id" TEXT NOT NULL,
    "publicationId" TEXT NOT NULL,
    "hostname" TEXT NOT NULL,
    "status" "PublicationDomainStatus" NOT NULL DEFAULT 'PENDING',
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "verification" JSONB,
    "dnsRecords" JSONB,
    "lastCheckedAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublicationDomain_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PublicationDomain_hostname_key" ON "PublicationDomain"("hostname");
CREATE INDEX "PublicationDomain_publicationId_status_idx" ON "PublicationDomain"("publicationId", "status");

ALTER TABLE "PublicationDomain"
ADD CONSTRAINT "PublicationDomain_publicationId_fkey"
FOREIGN KEY ("publicationId") REFERENCES "Publication"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "PublicationDomain" (
  "id",
  "publicationId",
  "hostname",
  "status",
  "isPrimary",
  "lastCheckedAt",
  "verifiedAt",
  "createdAt",
  "updatedAt"
)
SELECT
  'domain_' || md5("id" || ':' || "domain"),
  "id",
  lower("domain"),
  'VERIFIED'::"PublicationDomainStatus",
  true,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM "Publication"
WHERE "domain" IS NOT NULL
ON CONFLICT ("hostname") DO NOTHING;
