-- Full movie metadata written by the sync cron, so list/filter/detail reads never need KKPhim.
ALTER TABLE "public"."movies"
  ADD COLUMN "castNames"    TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "directors"    TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "countries"    TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "genreSlugs"   TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "countrySlugs" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "castDetails"  JSONB,
  ADD COLUMN "kkType"       TEXT,
  ADD COLUMN "year"         INTEGER,
  ADD COLUMN "syncedAt"     TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "movies_kkType_idx"       ON "public"."movies"("kkType");
CREATE INDEX IF NOT EXISTS "movies_year_idx"         ON "public"."movies"("year");
CREATE INDEX IF NOT EXISTS "movies_modifiedAt_idx"   ON "public"."movies"("modifiedAt");
CREATE INDEX IF NOT EXISTS "movies_syncedAt_idx"     ON "public"."movies"("syncedAt");
CREATE INDEX IF NOT EXISTS "movies_genreSlugs_idx"   ON "public"."movies" USING GIN ("genreSlugs");
CREATE INDEX IF NOT EXISTS "movies_countrySlugs_idx" ON "public"."movies" USING GIN ("countrySlugs");

-- Year for rows that already carry a release date (KKPhim stores the year as Jan 1st); the cron fills the rest.
UPDATE "public"."movies" SET "year" = EXTRACT(YEAR FROM "releaseDate")::INTEGER WHERE "releaseDate" IS NOT NULL AND "year" IS NULL;
