-- Everything that was once added with `prisma db push` and so never got a migration. Without it the migrations after
-- this one fail on an empty database ("actors" does not exist).
-- A database that already has "actors" went through `db push`: there this migration does nothing.
DO $migration$
BEGIN
  IF to_regclass('public.actors') IS NOT NULL THEN
    RETURN;
  END IF;

  CREATE EXTENSION IF NOT EXISTS vector;

  CREATE SCHEMA IF NOT EXISTS "reviews";

  CREATE TYPE "AvailabilityStatus" AS ENUM ('PENDING', 'NOTIFIED', 'DISMISSED');

  CREATE TYPE "ReportStatus" AS ENUM ('PENDING', 'RESOLVED', 'REJECTED');

  CREATE TYPE "reviews"."ReviewPostStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

  CREATE TYPE "reviews"."LikeType" AS ENUM ('LIKE', 'DISLIKE');

  CREATE TYPE "SkipIntroStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

  CREATE TYPE "CrawlerStatus" AS ENUM ('IDLE', 'RUNNING', 'PAUSED', 'FAILED', 'COMPLETED');

  CREATE TYPE "SyncStatus" AS ENUM ('PENDING', 'SUCCESS', 'FAILED');

  CREATE TYPE "SyncType" AS ENUM ('MANUAL', 'AUTO');

  CREATE TYPE "UserEventType" AS ENUM ('REACTION_LOVE', 'REACTION_GOOD', 'REACTION_MEH', 'FAVORITE_ADD', 'FAVORITE_REMOVE', 'WATCHLIST_ADD', 'WATCHLIST_REMOVE', 'WATCH_COMPLETED', 'WATCH_ABANDONED', 'WATCH_PARTIAL', 'WATCH_REWATCH', 'SEARCH_CLICK', 'VIEW_DETAIL', 'COMMENT_POST');

  CREATE TYPE "UserTier" AS ENUM ('FREE', 'PRO');

  CREATE TYPE "RoomVisibility" AS ENUM ('PUBLIC', 'PRIVATE');

  CREATE TYPE "RoomStatus" AS ENUM ('WAITING', 'ACTIVE', 'PAUSED', 'ENDED');

  CREATE TYPE "ParticipantRole" AS ENUM ('OWNER', 'MODERATOR', 'VIEWER');

  CREATE TYPE "MessageType" AS ENUM ('TEXT', 'EMOJI', 'SYSTEM', 'IMAGE', 'GIF');

  ALTER TABLE "movie_reactions" DROP CONSTRAINT "movie_reactions_movieId_fkey";

  ALTER TABLE "top_banners" DROP CONSTRAINT "top_banners_movie_id_fkey";

  DROP INDEX "movies_externalId_key";

  DROP INDEX "watch_history_userId_movieId_episodeNumber_key";

  ALTER TABLE "comments" ADD COLUMN     "imageUrl" TEXT,
  ADD COLUMN     "repliedToUserId" TEXT,
  ADD COLUMN     "type" "MessageType" NOT NULL DEFAULT 'TEXT';

  ALTER TABLE "favorites" ADD COLUMN     "availabilityStatus" "AvailabilityStatus" NOT NULL DEFAULT 'PENDING',
  ADD COLUMN     "notifyOnNewEpisode" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN     "notifyWhenAvailable" BOOLEAN NOT NULL DEFAULT false;

  ALTER TABLE "movie_reactions" ADD COLUMN     "review" TEXT;

  ALTER TABLE "movies" ADD COLUMN     "backdrops" TEXT[],
  ADD COLUMN     "embedding" vector(3072),
  ADD COLUMN     "embedding_768" vector(768),
  ADD COLUMN     "episodeCurrent" TEXT,
  ADD COLUMN     "isBilingual" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN     "lang" TEXT,
  ADD COLUMN     "logoUrl" TEXT,
  ADD COLUMN     "modifiedAt" TIMESTAMP(3),
  ADD COLUMN     "posters" TEXT[],
  ADD COLUMN     "quality" TEXT,
  ADD COLUMN     "slug" TEXT,
  ADD COLUMN     "status" TEXT,
  ADD COLUMN     "time" TEXT,
  ADD COLUMN     "viewCount" INTEGER NOT NULL DEFAULT 0;

  ALTER TABLE "top_banners" ADD COLUMN     "backdrops" TEXT[],
  ADD COLUMN     "episodeCurrent" TEXT,
  ADD COLUMN     "lang" TEXT,
  ADD COLUMN     "posters" TEXT[],
  ADD COLUMN     "quality" TEXT,
  ADD COLUMN     "slug" TEXT;

  ALTER TABLE "users" ADD COLUMN     "backdrop" TEXT,
  ADD COLUMN     "bio" TEXT,
  ADD COLUMN     "gender" TEXT,
  ADD COLUMN     "lastEventProcessedAt" TIMESTAMP(3),
  ADD COLUMN     "tier" "UserTier" NOT NULL DEFAULT 'FREE',
  ADD COLUMN     "userEmbedding" vector(768);

  ALTER TABLE "watch_history" ADD COLUMN     "duration" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN     "serverDisplayName" TEXT,
  ADD COLUMN     "watchedTime" DOUBLE PRECISION NOT NULL DEFAULT 0;

  CREATE TABLE "view_events" (
      "id" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "movieId" TEXT NOT NULL,
      "episodeNumber" INTEGER,
      "platform" TEXT NOT NULL DEFAULT 'unknown',
      "watchedSeconds" INTEGER NOT NULL DEFAULT 0,
      "durationSeconds" INTEGER NOT NULL DEFAULT 0,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "view_events_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "curated_movies" (
      "id" TEXT NOT NULL,
      "externalId" TEXT,
      "movie_id" TEXT,
      "order" INTEGER NOT NULL DEFAULT 0,
      "listKey" TEXT NOT NULL,
      "isActive" BOOLEAN NOT NULL DEFAULT true,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,
      "ageRating" TEXT,
      "category" TEXT,

      CONSTRAINT "curated_movies_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "curated_lists" (
      "id" TEXT NOT NULL,
      "key" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "description" TEXT,
      "layoutType" TEXT NOT NULL DEFAULT 'POSTER_ROW',
      "isActive" BOOLEAN NOT NULL DEFAULT true,
      "order" INTEGER NOT NULL DEFAULT 0,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,

      CONSTRAINT "curated_lists_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "actors" (
      "id" TEXT NOT NULL,
      "externalId" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "alternativeNames" TEXT[],
      "alternativeNamesCheckedAt" TIMESTAMP(3),
      "profileUrl" TEXT,
      "knownForDepartment" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "actors_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "production_companies" (
      "id" TEXT NOT NULL,
      "externalId" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "logoUrl" TEXT,
      "backdropUrl" TEXT,
      "originCountry" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,

      CONSTRAINT "production_companies_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "watchlists" (
      "id" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "description" TEXT,
      "isPublic" BOOLEAN NOT NULL DEFAULT false,
      "coverImage" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,

      CONSTRAINT "watchlists_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "watchlist_movies" (
      "id" TEXT NOT NULL,
      "watchlistId" TEXT NOT NULL,
      "movieId" TEXT NOT NULL,
      "note" TEXT,
      "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "watchlist_movies_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "collections" (
      "id" TEXT NOT NULL,
      "tmdbId" TEXT,
      "name" TEXT NOT NULL,
      "slug" TEXT NOT NULL,
      "description" TEXT,
      "posterUrl" TEXT,
      "backdropUrl" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,

      CONSTRAINT "collections_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "collection_movies" (
      "id" TEXT NOT NULL,
      "collectionId" TEXT NOT NULL,
      "movieId" TEXT NOT NULL,
      "order" INTEGER NOT NULL DEFAULT 0,

      CONSTRAINT "collection_movies_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "subtitles" (
      "id" TEXT NOT NULL,
      "movieId" TEXT NOT NULL,
      "episodeNumber" INTEGER,
      "language" TEXT NOT NULL,
      "label" TEXT NOT NULL,
      "url" TEXT NOT NULL,
      "isDefault" BOOLEAN NOT NULL DEFAULT false,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,

      CONSTRAINT "subtitles_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "movie_reports" (
      "id" TEXT NOT NULL,
      "movieId" TEXT NOT NULL,
      "episodeId" TEXT,
      "userId" TEXT NOT NULL,
      "reason" TEXT NOT NULL,
      "details" TEXT,
      "status" "ReportStatus" NOT NULL DEFAULT 'PENDING',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,

      CONSTRAINT "movie_reports_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "reviews"."review_categories" (
      "id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "slug" TEXT NOT NULL,
      "description" TEXT,
      "logo" TEXT,
      "color" TEXT,
      "order" INTEGER NOT NULL DEFAULT 0,
      "isActive" BOOLEAN NOT NULL DEFAULT true,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,

      CONSTRAINT "review_categories_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "reviews"."review_sections" (
      "id" TEXT NOT NULL,
      "name" TEXT NOT NULL,
      "slug" TEXT NOT NULL,
      "description" TEXT,
      "layoutType" TEXT NOT NULL DEFAULT 'SPOTLIGHT',
      "order" INTEGER NOT NULL DEFAULT 0,
      "isActive" BOOLEAN NOT NULL DEFAULT true,
      "categoryId" TEXT NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,
      "backgroundColor" TEXT,

      CONSTRAINT "review_sections_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "reviews"."review_posts" (
      "id" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "slug" TEXT NOT NULL,
      "content" TEXT NOT NULL,
      "thumbnail" TEXT,
      "backdrop" TEXT,
      "logoUrl" TEXT,
      "images" TEXT[],
      "color" TEXT,
      "excerpt" TEXT,
      "viewCount" INTEGER NOT NULL DEFAULT 0,
      "isFeatured" BOOLEAN NOT NULL DEFAULT false,
      "status" "reviews"."ReviewPostStatus" NOT NULL DEFAULT 'DRAFT',
      "movieSlug" TEXT,
      "tmdbId" INTEGER,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,
      "authorId" TEXT NOT NULL,
      "sectionId" TEXT,

      CONSTRAINT "review_posts_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "reviews"."review_comments" (
      "id" TEXT NOT NULL,
      "postId" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "content" TEXT NOT NULL,
      "parentId" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,

      CONSTRAINT "review_comments_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "reviews"."review_likes" (
      "id" TEXT NOT NULL,
      "postId" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "type" "reviews"."LikeType" NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "review_likes_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "skip_intros" (
      "id" TEXT NOT NULL,
      "movieId" TEXT NOT NULL,
      "episodeNumber" INTEGER,
      "introStart" DOUBLE PRECISION NOT NULL,
      "introEnd" DOUBLE PRECISION NOT NULL,
      "status" "SkipIntroStatus" NOT NULL DEFAULT 'PENDING',
      "contributorId" TEXT,
      "voteCount" INTEGER NOT NULL DEFAULT 0,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,

      CONSTRAINT "skip_intros_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "skip_intro_votes" (
      "id" TEXT NOT NULL,
      "skipIntroId" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "voteType" "VoteType" NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "skip_intro_votes_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "crawler_state" (
      "id" TEXT NOT NULL DEFAULT 'ophim_full_sync',
      "status" "CrawlerStatus" NOT NULL DEFAULT 'IDLE',
      "currentPage" INTEGER NOT NULL DEFAULT 1,
      "totalPages" INTEGER NOT NULL DEFAULT 0,
      "totalItems" INTEGER NOT NULL DEFAULT 0,
      "lastUpdated" TIMESTAMP(3) NOT NULL,

      CONSTRAINT "crawler_state_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "sync_history" (
      "id" TEXT NOT NULL,
      "movieId" TEXT,
      "externalId" TEXT NOT NULL,
      "source" TEXT NOT NULL,
      "type" "SyncType" NOT NULL DEFAULT 'AUTO',
      "status" "SyncStatus" NOT NULL DEFAULT 'PENDING',
      "errorMessage" TEXT,
      "details" JSONB,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,

      CONSTRAINT "sync_history_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "movie_sync_states" (
      "id" TEXT NOT NULL,
      "movieSlug" TEXT NOT NULL,
      "tmdbId" TEXT,
      "latestEpisode" TEXT NOT NULL,
      "modifiedTime" TIMESTAMP(3) NOT NULL,
      "updatedAt" TIMESTAMP(3) NOT NULL,

      CONSTRAINT "movie_sync_states_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "cron_job_logs" (
      "id" TEXT NOT NULL,
      "jobName" TEXT NOT NULL,
      "status" TEXT NOT NULL,
      "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "completedAt" TIMESTAMP(3),
      "durationMs" INTEGER,
      "processedCount" INTEGER NOT NULL DEFAULT 0,
      "alertCount" INTEGER NOT NULL DEFAULT 0,
      "errorMessage" TEXT,

      CONSTRAINT "cron_job_logs_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "app_settings" (
      "key" TEXT NOT NULL,
      "value" JSONB NOT NULL,
      "updatedBy" TEXT,
      "updatedAt" TIMESTAMP(3) NOT NULL,

      CONSTRAINT "app_settings_pkey" PRIMARY KEY ("key")
  );

  CREATE TABLE "user_events" (
      "id" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "movieId" TEXT NOT NULL,
      "eventType" "UserEventType" NOT NULL,
      "weight" DOUBLE PRECISION NOT NULL,
      "metadata" JSONB,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "user_events_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "refresh_tokens" (
      "id" TEXT NOT NULL,
      "token" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "expiresAt" TIMESTAMP(3) NOT NULL,
      "isRevoked" BOOLEAN NOT NULL DEFAULT false,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "notifications" (
      "id" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "type" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "message" TEXT NOT NULL,
      "data" JSONB,
      "isRead" BOOLEAN NOT NULL DEFAULT false,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "search_histories" (
      "id" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "query" TEXT NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "search_histories_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "popular_search_keywords" (
      "id" TEXT NOT NULL,
      "keyword" TEXT NOT NULL,
      "normalized" TEXT NOT NULL,
      "searchCount" INTEGER NOT NULL DEFAULT 1,
      "lastSearched" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "popular_search_keywords_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "device_tokens" (
      "id" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "token" TEXT NOT NULL,
      "platform" TEXT NOT NULL DEFAULT 'android',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "device_tokens_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "watch_together_rooms" (
      "id" TEXT NOT NULL,
      "ownerId" TEXT NOT NULL,
      "movieId" TEXT NOT NULL,
      "title" TEXT NOT NULL,
      "visibility" "RoomVisibility" NOT NULL,
      "password" TEXT,
      "posterUrl" TEXT,
      "backdropUrl" TEXT,
      "maxParticipants" INTEGER NOT NULL DEFAULT 16,
      "currentParticipants" INTEGER NOT NULL DEFAULT 0,
      "status" "RoomStatus" NOT NULL DEFAULT 'WAITING',
      "agoraChannelName" TEXT NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL,
      "playbackRate" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
      "serverTime" BIGINT NOT NULL DEFAULT 0,
      "syncState" TEXT NOT NULL DEFAULT 'paused',
      "videoTime" DOUBLE PRECISION NOT NULL DEFAULT 0,
      "currentEpisode" INTEGER NOT NULL DEFAULT 1,
      "serverIndex" INTEGER NOT NULL DEFAULT 0,
      "publicCode" TEXT NOT NULL,

      CONSTRAINT "watch_together_rooms_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "watch_together_participants" (
      "id" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "roomId" TEXT NOT NULL,
      "role" "ParticipantRole" NOT NULL DEFAULT 'VIEWER',
      "isVideoEnabled" BOOLEAN NOT NULL DEFAULT true,
      "isAudioEnabled" BOOLEAN NOT NULL DEFAULT true,
      "socketId" TEXT NOT NULL,
      "agoraUid" INTEGER NOT NULL,
      "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "watch_together_participants_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "watch_together_messages" (
      "id" TEXT NOT NULL,
      "roomId" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      "content" TEXT NOT NULL,
      "type" "MessageType" NOT NULL DEFAULT 'TEXT',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "watch_together_messages_pkey" PRIMARY KEY ("id")
  );

  CREATE TABLE "_MovieToProductionCompany" (
      "A" TEXT NOT NULL,
      "B" TEXT NOT NULL,

      CONSTRAINT "_MovieToProductionCompany_AB_pkey" PRIMARY KEY ("A","B")
  );

  CREATE TABLE "_ActorToMovie" (
      "A" TEXT NOT NULL,
      "B" TEXT NOT NULL,

      CONSTRAINT "_ActorToMovie_AB_pkey" PRIMARY KEY ("A","B")
  );

  CREATE TABLE "reviews"."_PostToCategory" (
      "A" TEXT NOT NULL,
      "B" TEXT NOT NULL,

      CONSTRAINT "_PostToCategory_AB_pkey" PRIMARY KEY ("A","B")
  );

  CREATE INDEX "view_events_createdAt_idx" ON "view_events"("createdAt");

  CREATE INDEX "view_events_userId_movieId_createdAt_idx" ON "view_events"("userId", "movieId", "createdAt");

  CREATE INDEX "view_events_movieId_idx" ON "view_events"("movieId");

  CREATE INDEX "curated_movies_listKey_order_idx" ON "curated_movies"("listKey", "order");

  CREATE INDEX "curated_movies_movie_id_idx" ON "curated_movies"("movie_id");

  CREATE UNIQUE INDEX "curated_movies_listKey_externalId_key" ON "curated_movies"("listKey", "externalId");

  CREATE UNIQUE INDEX "curated_lists_key_key" ON "curated_lists"("key");

  CREATE UNIQUE INDEX "actors_externalId_key" ON "actors"("externalId");

  CREATE UNIQUE INDEX "production_companies_externalId_key" ON "production_companies"("externalId");

  CREATE INDEX "watchlists_userId_idx" ON "watchlists"("userId");

  CREATE INDEX "watchlist_movies_watchlistId_idx" ON "watchlist_movies"("watchlistId");

  CREATE UNIQUE INDEX "watchlist_movies_watchlistId_movieId_key" ON "watchlist_movies"("watchlistId", "movieId");

  CREATE UNIQUE INDEX "collections_tmdbId_key" ON "collections"("tmdbId");

  CREATE UNIQUE INDEX "collections_slug_key" ON "collections"("slug");

  CREATE INDEX "collections_tmdbId_idx" ON "collections"("tmdbId");

  CREATE UNIQUE INDEX "collection_movies_collectionId_movieId_key" ON "collection_movies"("collectionId", "movieId");

  CREATE INDEX "subtitles_movieId_episodeNumber_idx" ON "subtitles"("movieId", "episodeNumber");

  CREATE INDEX "movie_reports_movieId_idx" ON "movie_reports"("movieId");

  CREATE INDEX "movie_reports_userId_idx" ON "movie_reports"("userId");

  CREATE INDEX "movie_reports_status_idx" ON "movie_reports"("status");

  CREATE UNIQUE INDEX "review_categories_slug_key" ON "reviews"."review_categories"("slug");

  CREATE INDEX "review_sections_categoryId_order_idx" ON "reviews"."review_sections"("categoryId", "order");

  CREATE UNIQUE INDEX "review_sections_categoryId_slug_key" ON "reviews"."review_sections"("categoryId", "slug");

  CREATE UNIQUE INDEX "review_posts_slug_key" ON "reviews"."review_posts"("slug");

  CREATE INDEX "review_posts_slug_idx" ON "reviews"."review_posts"("slug");

  CREATE INDEX "review_posts_movieSlug_idx" ON "reviews"."review_posts"("movieSlug");

  CREATE INDEX "review_posts_authorId_idx" ON "reviews"."review_posts"("authorId");

  CREATE INDEX "review_posts_sectionId_idx" ON "reviews"."review_posts"("sectionId");

  CREATE INDEX "review_comments_postId_idx" ON "reviews"."review_comments"("postId");

  CREATE INDEX "review_comments_userId_idx" ON "reviews"."review_comments"("userId");

  CREATE UNIQUE INDEX "review_likes_userId_postId_key" ON "reviews"."review_likes"("userId", "postId");

  CREATE INDEX "skip_intros_movieId_episodeNumber_idx" ON "skip_intros"("movieId", "episodeNumber");

  CREATE INDEX "skip_intros_status_idx" ON "skip_intros"("status");

  CREATE UNIQUE INDEX "skip_intro_votes_skipIntroId_userId_key" ON "skip_intro_votes"("skipIntroId", "userId");

  CREATE UNIQUE INDEX "movie_sync_states_movieSlug_key" ON "movie_sync_states"("movieSlug");

  CREATE INDEX "cron_job_logs_jobName_startedAt_idx" ON "cron_job_logs"("jobName", "startedAt");

  CREATE INDEX "user_events_userId_createdAt_idx" ON "user_events"("userId", "createdAt");

  CREATE INDEX "user_events_userId_eventType_idx" ON "user_events"("userId", "eventType");

  CREATE UNIQUE INDEX "refresh_tokens_token_key" ON "refresh_tokens"("token");

  CREATE INDEX "refresh_tokens_userId_idx" ON "refresh_tokens"("userId");

  CREATE INDEX "refresh_tokens_token_idx" ON "refresh_tokens"("token");

  CREATE INDEX "notifications_userId_isRead_idx" ON "notifications"("userId", "isRead");

  CREATE INDEX "notifications_userId_createdAt_idx" ON "notifications"("userId", "createdAt");

  CREATE INDEX "search_histories_userId_updatedAt_idx" ON "search_histories"("userId", "updatedAt" DESC);

  CREATE UNIQUE INDEX "search_histories_userId_query_key" ON "search_histories"("userId", "query");

  CREATE UNIQUE INDEX "popular_search_keywords_keyword_key" ON "popular_search_keywords"("keyword");

  CREATE INDEX "popular_search_keywords_normalized_idx" ON "popular_search_keywords"("normalized");

  CREATE INDEX "popular_search_keywords_searchCount_idx" ON "popular_search_keywords"("searchCount" DESC);

  CREATE UNIQUE INDEX "device_tokens_token_key" ON "device_tokens"("token");

  CREATE INDEX "device_tokens_userId_idx" ON "device_tokens"("userId");

  CREATE UNIQUE INDEX "watch_together_rooms_agoraChannelName_key" ON "watch_together_rooms"("agoraChannelName");

  CREATE UNIQUE INDEX "watch_together_rooms_publicCode_key" ON "watch_together_rooms"("publicCode");

  CREATE INDEX "watch_together_rooms_visibility_status_idx" ON "watch_together_rooms"("visibility", "status");

  CREATE INDEX "watch_together_rooms_ownerId_idx" ON "watch_together_rooms"("ownerId");

  CREATE INDEX "watch_together_participants_roomId_idx" ON "watch_together_participants"("roomId");

  CREATE UNIQUE INDEX "watch_together_participants_userId_roomId_key" ON "watch_together_participants"("userId", "roomId");

  CREATE INDEX "watch_together_messages_roomId_createdAt_idx" ON "watch_together_messages"("roomId", "createdAt");

  CREATE INDEX "_MovieToProductionCompany_B_index" ON "_MovieToProductionCompany"("B");

  CREATE INDEX "_ActorToMovie_B_index" ON "_ActorToMovie"("B");

  CREATE INDEX "_PostToCategory_B_index" ON "reviews"."_PostToCategory"("B");

  CREATE INDEX "favorites_notifyWhenAvailable_availabilityStatus_idx" ON "favorites"("notifyWhenAvailable", "availabilityStatus");

  CREATE INDEX "movie_reactions_movieId_idx" ON "movie_reactions"("movieId");

  CREATE INDEX "movies_slug_idx" ON "movies"("slug");

  CREATE INDEX "movies_modifiedAt_idx" ON "movies"("modifiedAt");

  CREATE INDEX "top_banners_slug_idx" ON "top_banners"("slug");

  CREATE UNIQUE INDEX "watch_history_userId_movieId_key" ON "watch_history"("userId", "movieId");

  ALTER TABLE "view_events" ADD CONSTRAINT "view_events_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "view_events" ADD CONSTRAINT "view_events_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "comments" ADD CONSTRAINT "comments_repliedToUserId_fkey" FOREIGN KEY ("repliedToUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

  ALTER TABLE "top_banners" ADD CONSTRAINT "top_banners_movie_id_fkey" FOREIGN KEY ("movie_id") REFERENCES "movies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

  ALTER TABLE "curated_movies" ADD CONSTRAINT "curated_movies_movie_id_fkey" FOREIGN KEY ("movie_id") REFERENCES "movies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

  ALTER TABLE "curated_movies" ADD CONSTRAINT "curated_movies_listKey_fkey" FOREIGN KEY ("listKey") REFERENCES "curated_lists"("key") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "watchlists" ADD CONSTRAINT "watchlists_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "watchlist_movies" ADD CONSTRAINT "watchlist_movies_watchlistId_fkey" FOREIGN KEY ("watchlistId") REFERENCES "watchlists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "watchlist_movies" ADD CONSTRAINT "watchlist_movies_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "collection_movies" ADD CONSTRAINT "collection_movies_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "collection_movies" ADD CONSTRAINT "collection_movies_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "subtitles" ADD CONSTRAINT "subtitles_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "movie_reports" ADD CONSTRAINT "movie_reports_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "movie_reports" ADD CONSTRAINT "movie_reports_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "reviews"."review_sections" ADD CONSTRAINT "review_sections_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "reviews"."review_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "reviews"."review_posts" ADD CONSTRAINT "review_posts_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "reviews"."review_sections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

  ALTER TABLE "reviews"."review_comments" ADD CONSTRAINT "review_comments_postId_fkey" FOREIGN KEY ("postId") REFERENCES "reviews"."review_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "reviews"."review_comments" ADD CONSTRAINT "review_comments_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "reviews"."review_comments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "reviews"."review_likes" ADD CONSTRAINT "review_likes_postId_fkey" FOREIGN KEY ("postId") REFERENCES "reviews"."review_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "skip_intros" ADD CONSTRAINT "skip_intros_contributorId_fkey" FOREIGN KEY ("contributorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

  ALTER TABLE "skip_intro_votes" ADD CONSTRAINT "skip_intro_votes_skipIntroId_fkey" FOREIGN KEY ("skipIntroId") REFERENCES "skip_intros"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "skip_intro_votes" ADD CONSTRAINT "skip_intro_votes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "user_events" ADD CONSTRAINT "user_events_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "user_events" ADD CONSTRAINT "user_events_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "search_histories" ADD CONSTRAINT "search_histories_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "device_tokens" ADD CONSTRAINT "device_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "watch_together_rooms" ADD CONSTRAINT "watch_together_rooms_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "watch_together_participants" ADD CONSTRAINT "watch_together_participants_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "watch_together_rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "watch_together_participants" ADD CONSTRAINT "watch_together_participants_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "watch_together_messages" ADD CONSTRAINT "watch_together_messages_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "watch_together_rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "watch_together_messages" ADD CONSTRAINT "watch_together_messages_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "_MovieToProductionCompany" ADD CONSTRAINT "_MovieToProductionCompany_A_fkey" FOREIGN KEY ("A") REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "_MovieToProductionCompany" ADD CONSTRAINT "_MovieToProductionCompany_B_fkey" FOREIGN KEY ("B") REFERENCES "production_companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "_ActorToMovie" ADD CONSTRAINT "_ActorToMovie_A_fkey" FOREIGN KEY ("A") REFERENCES "actors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "_ActorToMovie" ADD CONSTRAINT "_ActorToMovie_B_fkey" FOREIGN KEY ("B") REFERENCES "movies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "reviews"."_PostToCategory" ADD CONSTRAINT "_PostToCategory_A_fkey" FOREIGN KEY ("A") REFERENCES "reviews"."review_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

  ALTER TABLE "reviews"."_PostToCategory" ADD CONSTRAINT "_PostToCategory_B_fkey" FOREIGN KEY ("B") REFERENCES "reviews"."review_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
END
$migration$;
