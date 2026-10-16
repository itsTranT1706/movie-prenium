-- Logo whitelist enforced by the database (not applied automatically; review, then run once).
-- A logo is either NULL, an owned file under movies/logo/, or a TMDB image URL.
-- Order matters: clean existing rows first, otherwise ADD CONSTRAINT fails.

BEGIN;

-- 1) Backups (idempotent)
CREATE TABLE IF NOT EXISTS public._backup_movie_logo_20261016 AS
  SELECT id, "logoUrl" FROM public.movies
   WHERE "logoUrl" IS NOT NULL
     AND "logoUrl" !~ '^(movies/logo/|https://image\.tmdb\.org/)';
CREATE TABLE IF NOT EXISTS public._backup_banner_logo_20261016 AS
  SELECT id, "logoUrl" FROM public.top_banners
   WHERE "logoUrl" IS NOT NULL
     AND "logoUrl" !~ '^(movies/logo/|https://image\.tmdb\.org/)';

-- 2) Clean: anything that is not a valid logo becomes NULL (clients then show the title text)
UPDATE public.movies      SET "logoUrl" = NULL
 WHERE "logoUrl" IS NOT NULL AND "logoUrl" !~ '^(movies/logo/|https://image\.tmdb\.org/)';
UPDATE public.top_banners SET "logoUrl" = NULL
 WHERE "logoUrl" IS NOT NULL AND "logoUrl" !~ '^(movies/logo/|https://image\.tmdb\.org/)';

-- 3) Enforce for every future write, whatever the writer (code, script, SQL console)
ALTER TABLE public.movies      ADD CONSTRAINT movies_logo_whitelist
  CHECK ("logoUrl" IS NULL OR "logoUrl" ~ '^(movies/logo/|https://image\.tmdb\.org/)');
ALTER TABLE public.top_banners ADD CONSTRAINT top_banners_logo_whitelist
  CHECK ("logoUrl" IS NULL OR "logoUrl" ~ '^(movies/logo/|https://image\.tmdb\.org/)');

COMMIT;

-- Rollback of the data: UPDATE public.movies m SET "logoUrl"=b."logoUrl" FROM public._backup_movie_logo_20261016 b WHERE b.id=m.id;
--                       UPDATE public.top_banners t SET "logoUrl"=b."logoUrl" FROM public._backup_banner_logo_20261016 b WHERE b.id=t.id;
-- Drop constraints: ALTER TABLE public.movies DROP CONSTRAINT movies_logo_whitelist; (same for top_banners)
