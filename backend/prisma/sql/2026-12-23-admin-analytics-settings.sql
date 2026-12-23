-- Tables behind the admin "Thống kê" and "Cài đặt" screens (not applied automatically; review, then run once).
-- Additive only: no existing table or row is changed. Safe to run before or after deploying the code.

BEGIN;

CREATE TABLE IF NOT EXISTS public.view_events (
  "id"              TEXT PRIMARY KEY,
  "userId"          TEXT NOT NULL REFERENCES public.users("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "movieId"         TEXT NOT NULL REFERENCES public.movies("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "episodeNumber"   INTEGER,
  "platform"        TEXT NOT NULL DEFAULT 'unknown',
  "watchedSeconds"  INTEGER NOT NULL DEFAULT 0,
  "durationSeconds" INTEGER NOT NULL DEFAULT 0,
  "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "view_events_createdAt_idx" ON public.view_events ("createdAt");
CREATE INDEX IF NOT EXISTS "view_events_userId_movieId_createdAt_idx" ON public.view_events ("userId", "movieId", "createdAt");
CREATE INDEX IF NOT EXISTS "view_events_movieId_idx" ON public.view_events ("movieId");

CREATE TABLE IF NOT EXISTS public.app_settings (
  "key"       TEXT PRIMARY KEY,
  "value"     JSONB NOT NULL,
  "updatedBy" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

-- Supabase exposes the public schema over its REST API. With RLS on and no policy only the backend's own role gets in.
ALTER TABLE public.view_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

COMMIT;

-- Rollback: DROP TABLE public.view_events; DROP TABLE public.app_settings;
