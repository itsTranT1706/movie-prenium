-- Search/list speed. Additive only: nothing existing is dropped or altered.
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- unaccent() is only STABLE, so it cannot be used in an index. This wrapper pins the dictionary (schema-qualified)
-- and is declared IMMUTABLE; results are identical to unaccent(text).
CREATE OR REPLACE FUNCTION public.f_unaccent(text) RETURNS text
  LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
  AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $$;

-- Trigram indexes behind `public.f_unaccent(col) ILIKE '%text%'` (and `slug ILIKE`).
CREATE INDEX IF NOT EXISTS "movies_title_unaccent_trgm_idx"
  ON "public"."movies" USING GIN (public.f_unaccent("title") gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "movies_originalTitle_unaccent_trgm_idx"
  ON "public"."movies" USING GIN (public.f_unaccent("originalTitle") gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "movies_slug_trgm_idx"
  ON "public"."movies" USING GIN ("slug" gin_trgm_ops);

-- Default list ordering (newest update first) for the catalog.
CREATE INDEX IF NOT EXISTS "movies_catalog_order_idx"
  ON "public"."movies" ("modifiedAt" DESC NULLS LAST, "createdAt" DESC)
  WHERE "slug" IS NOT NULL;
