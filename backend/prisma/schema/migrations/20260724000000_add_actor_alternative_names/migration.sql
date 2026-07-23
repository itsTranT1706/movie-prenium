ALTER TABLE public.actors ADD COLUMN IF NOT EXISTS "alternativeNames" TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE public.actors ADD COLUMN IF NOT EXISTS "alternativeNamesCheckedAt" TIMESTAMPTZ;
