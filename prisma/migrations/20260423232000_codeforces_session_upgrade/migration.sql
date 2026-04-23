-- Upgrade Codeforces account linking:
-- - move to encrypted cookie jar storage
-- - store encrypted login credentials for auto-refresh
-- - track session status and verification metadata

ALTER TABLE "users"
  ALTER COLUMN "cfCookies" TYPE TEXT;

ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "cfLogin" TEXT,
  ADD COLUMN IF NOT EXISTS "cfPassword" TEXT,
  ADD COLUMN IF NOT EXISTS "cfSessionStatus" TEXT DEFAULT 'DISCONNECTED',
  ADD COLUMN IF NOT EXISTS "cfLastVerifiedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "cfExpiresAt" TIMESTAMP(3);

UPDATE "users"
SET "cfSessionStatus" = 'DISCONNECTED'
WHERE "cfSessionStatus" IS NULL;
