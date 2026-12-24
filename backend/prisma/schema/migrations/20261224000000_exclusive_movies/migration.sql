-- Movies served from our own CMS. Additive only: existing rows keep their values.
-- AlterTable
ALTER TABLE "movies" ADD COLUMN     "exclusiveOnly" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "watermarkCode" TEXT;

-- CreateTable
CREATE TABLE "exclusive_movies" (
    "id" TEXT NOT NULL,
    "movieId" TEXT NOT NULL,
    "cmsMovieId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "linkedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exclusive_movies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exclusive_playbacks" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "movieId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'stream',
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exclusive_playbacks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "exclusive_movies_movieId_key" ON "exclusive_movies"("movieId");

-- CreateIndex
CREATE UNIQUE INDEX "exclusive_movies_cmsMovieId_key" ON "exclusive_movies"("cmsMovieId");

-- CreateIndex
CREATE INDEX "exclusive_movies_isActive_createdAt_idx" ON "exclusive_movies"("isActive", "createdAt");

-- CreateIndex
CREATE INDEX "exclusive_playbacks_userId_createdAt_idx" ON "exclusive_playbacks"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "exclusive_playbacks_createdAt_idx" ON "exclusive_playbacks"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "users_watermarkCode_key" ON "users"("watermarkCode");

-- AddForeignKey
ALTER TABLE "exclusive_movies" ADD CONSTRAINT "exclusive_movies_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exclusive_playbacks" ADD CONSTRAINT "exclusive_playbacks_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exclusive_playbacks" ADD CONSTRAINT "exclusive_playbacks_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Supabase exposes the public schema over its REST API. With RLS on and no policy only the backend's own role gets in.
ALTER TABLE "exclusive_movies" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "exclusive_playbacks" ENABLE ROW LEVEL SECURITY;
