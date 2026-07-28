ALTER TYPE "SubscriberTier" ADD VALUE 'COMPLIMENTARY';

CREATE TYPE "GiftInvitationStatus" AS ENUM (
  'PENDING',
  'ACCEPTED',
  'REVOKED',
  'EXPIRED',
  'FAILED'
);

ALTER TABLE "Subscriber"
ADD COLUMN "complimentaryGrantedAt" TIMESTAMP(3),
ADD COLUMN "complimentaryGrantedBy" TEXT;

CREATE TABLE "GiftInvitation" (
  "id" TEXT NOT NULL,
  "publicationId" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "name" TEXT,
  "message" TEXT,
  "tokenHash" TEXT NOT NULL,
  "status" "GiftInvitationStatus" NOT NULL DEFAULT 'PENDING',
  "giftedBy" TEXT NOT NULL,
  "monthlyValueCents" INTEGER NOT NULL DEFAULT 1200,
  "currency" TEXT NOT NULL DEFAULT 'EUR',
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "acceptedAt" TIMESTAMP(3),
  "acceptedSubscriberId" TEXT,
  "emailProviderId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "GiftInvitation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "GiftInvitation_tokenHash_key" ON "GiftInvitation"("tokenHash");
CREATE INDEX "GiftInvitation_publicationId_status_createdAt_idx"
ON "GiftInvitation"("publicationId", "status", "createdAt");
CREATE INDEX "GiftInvitation_publicationId_email_status_idx"
ON "GiftInvitation"("publicationId", "email", "status");

ALTER TABLE "GiftInvitation"
ADD CONSTRAINT "GiftInvitation_publicationId_fkey"
FOREIGN KEY ("publicationId") REFERENCES "Publication"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "GiftInvitation"
ADD CONSTRAINT "GiftInvitation_acceptedSubscriberId_fkey"
FOREIGN KEY ("acceptedSubscriberId") REFERENCES "Subscriber"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
