-- FCM tokens for push notifications. IF NOT EXISTS keeps it safe on databases already synced with `prisma db push`.
CREATE TABLE IF NOT EXISTS "public"."device_tokens" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "platform" TEXT NOT NULL DEFAULT 'android',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "device_tokens_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "device_tokens_token_key" ON "public"."device_tokens"("token");
CREATE INDEX IF NOT EXISTS "device_tokens_userId_idx" ON "public"."device_tokens"("userId");

DO $$ BEGIN
    ALTER TABLE "public"."device_tokens"
        ADD CONSTRAINT "device_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
