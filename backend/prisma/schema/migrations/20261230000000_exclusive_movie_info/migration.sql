-- Age rating, scores and awards of the movies we host. Additive only: existing rows keep their values.
-- AlterTable
ALTER TABLE "exclusive_movies" ADD COLUMN IF NOT EXISTS "info" JSONB;
