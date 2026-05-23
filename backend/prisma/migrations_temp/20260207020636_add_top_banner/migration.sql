-- CreateEnum
CREATE TYPE "ReactionType" AS ENUM ('MASTERPIECE', 'LOVE', 'GOOD', 'MEH');

-- CreateTable
CREATE TABLE "movie_reactions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "movieId" TEXT NOT NULL,
    "reaction" "ReactionType" NOT NULL,
    "score" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "movie_reactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "top_banners" (
    "id" TEXT NOT NULL,
    "externalId" TEXT,
    "title" TEXT NOT NULL,
    "originalTitle" TEXT,
    "mediaType" "MediaType" NOT NULL DEFAULT 'MOVIE',
    "description" TEXT,
    "posterUrl" TEXT,
    "backdropUrl" TEXT,
    "logoUrl" TEXT,
    "trailerUrl" TEXT,
    "releaseDate" TIMESTAMP(3),
    "duration" INTEGER,
    "rating" DOUBLE PRECISION,
    "genres" TEXT[],
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "top_banners_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "movie_reactions_userId_movieId_key" ON "movie_reactions"("userId", "movieId");

-- CreateIndex
CREATE UNIQUE INDEX "top_banners_externalId_key" ON "top_banners"("externalId");

-- AddForeignKey
ALTER TABLE "movie_reactions" ADD CONSTRAINT "movie_reactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movie_reactions" ADD CONSTRAINT "movie_reactions_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
