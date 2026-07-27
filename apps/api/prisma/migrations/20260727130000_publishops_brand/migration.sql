UPDATE "Publication"
SET
  "name" = 'PublishOps',
  "slug" = 'publishops',
  "domain" = 'publishops.dev',
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "slug" = 'relaypress';
