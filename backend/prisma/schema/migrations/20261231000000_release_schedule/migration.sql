-- Release schedule and the reminders set on it. Additive only: no existing table changes.
-- CreateTable
CREATE TABLE IF NOT EXISTS "public"."schedule_entries" (
    "id" TEXT NOT NULL,
    "titleKey" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "time" TEXT,
    "title" TEXT NOT NULL,
    "originalTitle" TEXT,
    "season" INTEGER,
    "episode" INTEGER,
    "lastEpisode" INTEGER,
    "episodeName" TEXT,
    "posterUrl" TEXT,
    "backdropUrl" TEXT,
    "genres" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "movieId" TEXT,
    "notifiedAt" TIMESTAMP(3),

    CONSTRAINT "schedule_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "public"."schedule_reminders" (
    "userId" TEXT NOT NULL,
    "titleKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "schedule_reminders_pkey" PRIMARY KEY ("userId","titleKey")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "schedule_entries_date_idx" ON "public"."schedule_entries"("date");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "schedule_entries_titleKey_idx" ON "public"."schedule_entries"("titleKey");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "schedule_entries_movieId_idx" ON "public"."schedule_entries"("movieId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "schedule_reminders_titleKey_idx" ON "public"."schedule_reminders"("titleKey");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "public"."schedule_entries" ADD CONSTRAINT "schedule_entries_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "public"."movies"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "public"."schedule_reminders" ADD CONSTRAINT "schedule_reminders_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Supabase exposes the public schema over its REST API. With RLS on and no policy only the backend's own role gets in.
ALTER TABLE "public"."schedule_entries" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."schedule_reminders" ENABLE ROW LEVEL SECURITY;
