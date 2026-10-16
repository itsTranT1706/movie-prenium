-- Backstop: the database must never hold a link to TMDB's image CDN (only our own image paths).
-- NOT applied automatically. Run it only after (1) the application code that stops writing those links is deployed and
-- (2) the existing links were re-hosted/cleared, otherwise ADD CONSTRAINT fails on the old rows (see the counts below).
--
-- Step 0: how many rows would violate it (all must be 0 before step 1)
--   SELECT 'movies.posterUrl' c, count(*) FROM public.movies WHERE "posterUrl" ~* '^https?://image\.tmdb\.org/' UNION ALL
--   SELECT 'movies.backdropUrl', count(*) FROM public.movies WHERE "backdropUrl" ~* '^https?://image\.tmdb\.org/' UNION ALL
--   SELECT 'movies.logoUrl', count(*) FROM public.movies WHERE "logoUrl" ~* '^https?://image\.tmdb\.org/' UNION ALL
--   SELECT 'movies.backdrops/posters', count(*) FROM public.movies WHERE EXISTS (SELECT 1 FROM unnest(backdrops || posters) x WHERE x ~* '^https?://image\.tmdb\.org/') UNION ALL
--   SELECT 'actors.profileUrl', count(*) FROM public.actors WHERE "profileUrl" ~* '^https?://image\.tmdb\.org/' UNION ALL
--   SELECT 'production_companies', count(*) FROM public.production_companies WHERE "logoUrl" ~* '^https?://image\.tmdb\.org/' OR "backdropUrl" ~* '^https?://image\.tmdb\.org/' UNION ALL
--   SELECT 'collections', count(*) FROM public.collections WHERE "posterUrl" ~* '^https?://image\.tmdb\.org/' OR "backdropUrl" ~* '^https?://image\.tmdb\.org/' UNION ALL
--   SELECT 'top_banners', count(*) FROM public.top_banners WHERE "posterUrl" ~* '^https?://image\.tmdb\.org/' OR "backdropUrl" ~* '^https?://image\.tmdb\.org/' OR "logoUrl" ~* '^https?://image\.tmdb\.org/';

BEGIN;

ALTER TABLE public.movies ADD CONSTRAINT movies_no_tmdb_image_links CHECK (
  COALESCE("posterUrl", '')   !~* '^https?://image\.tmdb\.org/' AND
  COALESCE("backdropUrl", '') !~* '^https?://image\.tmdb\.org/' AND
  COALESCE("logoUrl", '')     !~* '^https?://image\.tmdb\.org/' AND
  NOT (array_to_string(COALESCE(backdrops, '{}'), ' ') ~* 'https?://image\.tmdb\.org/') AND
  NOT (array_to_string(COALESCE(posters, '{}'), ' ')   ~* 'https?://image\.tmdb\.org/')
);

ALTER TABLE public.actors ADD CONSTRAINT actors_no_tmdb_image_links CHECK (
  COALESCE("profileUrl", '') !~* '^https?://image\.tmdb\.org/'
);

ALTER TABLE public.production_companies ADD CONSTRAINT production_companies_no_tmdb_image_links CHECK (
  COALESCE("logoUrl", '') !~* '^https?://image\.tmdb\.org/' AND COALESCE("backdropUrl", '') !~* '^https?://image\.tmdb\.org/'
);

ALTER TABLE public.collections ADD CONSTRAINT collections_no_tmdb_image_links CHECK (
  COALESCE("posterUrl", '') !~* '^https?://image\.tmdb\.org/' AND COALESCE("backdropUrl", '') !~* '^https?://image\.tmdb\.org/'
);

ALTER TABLE public.top_banners ADD CONSTRAINT top_banners_no_tmdb_image_links CHECK (
  COALESCE("posterUrl", '')   !~* '^https?://image\.tmdb\.org/' AND
  COALESCE("backdropUrl", '') !~* '^https?://image\.tmdb\.org/' AND
  COALESCE("logoUrl", '')     !~* '^https?://image\.tmdb\.org/'
);

COMMIT;

-- Rollback: ALTER TABLE public.movies DROP CONSTRAINT movies_no_tmdb_image_links; (same for the other four tables)
