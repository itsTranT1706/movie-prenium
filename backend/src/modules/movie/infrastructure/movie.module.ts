import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ImageModule } from '@/modules/image/infrastructure/image.module';
import {
  GetActorProfileUseCase,
  GetMovieCollectionUseCase,
  GetMovieDetailsUseCase,
  GetTopMoviesUseCase,
  SemanticSearchUseCase,
  StoreViewCountsUseCase,
  UnifiedSearchUseCase,
  ActorSyncService,
  MovieIngestService,
} from '../application';
import {
  ACTOR_MOVIE_MATCHER,
  ACTOR_REPOSITORY,
  ACTOR_SOURCE,
  BILINGUAL_MOVIES,
  LEADERBOARDS,
  MOVIE_CACHE,
  MOVIE_CATALOG_READER,
  MOVIE_CATALOG_WRITER,
  MOVIE_ENRICHER,
  MOVIE_INGEST,
  MOVIE_LOCATOR,
  MOVIE_METADATA,
  MOVIE_SOURCE,
  MOVIE_VECTORS,
  PRODUCTION_COMPANY_REPOSITORY,
  REACTION_REPOSITORY,
  STREAM_SOURCE,
  TEXT_EMBEDDER,
  VIEW_COUNTER,
} from '../domain';
import { KkphimClient } from './adapters/kkphim.client';
import { KkphimStreams } from './adapters/kkphim-streams';
import { PrismaReactionRepository } from './adapters/prisma-reaction.repository';
import { TMDBMovieProvider } from './adapters/tmdb-movie.provider';
import { KkphimMovieSource } from './adapters/kkphim-movie-source';
import { PrismaMovieCatalogReader } from './adapters/prisma-movie-catalog.reader';
import { PrismaMovieCatalogWriter } from './adapters/prisma-movie-catalog.writer';
import { PrismaViewCounter } from './adapters/prisma-view-counter';
import { RedisLeaderboards } from './adapters/redis-leaderboards';
import { TmdbActorSource } from './adapters/tmdb-actor-source';
import { TmdbMovieEnricher } from './adapters/tmdb-movie-enricher';
import { ActorController } from './controllers/actor.controller';
import { AdminActorController } from './controllers/admin-actor.controller';
import { MovieController } from './controllers/movie.controller';
import { MovieListController } from './controllers/movie-list.controller';
import { MovieReactionController } from './controllers/movie-reaction.controller';
import { MovieSearchController } from './controllers/movie-search.controller';
import { MovieSyncController } from './controllers/movie-sync.controller';
import { ProductionCompanyController } from './controllers/production-company.controller';
import { MoviePresenter } from './controllers/movie.presenter';
import { PrismaActorMovieMatcher } from './adapters/prisma-actor-movie-matcher';
import { PrismaActorRepository } from './adapters/prisma-actor.repository';
import { PrismaProductionCompanyRepository } from './adapters/prisma-production-company.repository';
import { ActorSyncJob } from './jobs/actor-sync.job';
import { BilingualCacheService } from './adapters/bilingual-cache.service';
import { GeminiEmbeddingService } from './adapters/gemini-embedding.service';
import { MovieCacheService } from './adapters/movie-cache.service';
import { MovieLocator } from './adapters/prisma-movie-locator';
import { MovieSyncCronService } from './jobs/movie-sync.job';
import { MovieViewJob } from './jobs/movie-view.job';
import { QdrantService } from './adapters/qdrant.service';

@Module({
  imports: [HttpModule, ImageModule],
  // Order matters: MovieController answers `/movies/:id`, so every fixed path has to come before it.
  controllers: [
    AdminActorController,
    MovieSyncController,
    MovieReactionController,
    MovieSearchController,
    MovieListController,
    ActorController,
    ProductionCompanyController,
    MovieController,
  ],
  providers: [
    GetActorProfileUseCase,
    GetMovieCollectionUseCase,
    GetMovieDetailsUseCase,
    GetTopMoviesUseCase,
    SemanticSearchUseCase,
    StoreViewCountsUseCase,
    UnifiedSearchUseCase,
    MoviePresenter,

    // The catalog behind its ports: point `useClass` elsewhere to move the store or the source.
    { provide: MOVIE_CATALOG_READER, useClass: PrismaMovieCatalogReader },
    { provide: MOVIE_CATALOG_WRITER, useClass: PrismaMovieCatalogWriter },
    { provide: ACTOR_REPOSITORY, useClass: PrismaActorRepository },
    { provide: PRODUCTION_COMPANY_REPOSITORY, useClass: PrismaProductionCompanyRepository },
    { provide: REACTION_REPOSITORY, useClass: PrismaReactionRepository },
    { provide: ACTOR_MOVIE_MATCHER, useClass: PrismaActorMovieMatcher },
    { provide: VIEW_COUNTER, useClass: PrismaViewCounter },
    KkphimClient,
    { provide: MOVIE_SOURCE, useClass: KkphimMovieSource },
    { provide: STREAM_SOURCE, useClass: KkphimStreams },
    { provide: MOVIE_METADATA, useClass: TMDBMovieProvider },
    { provide: ACTOR_SOURCE, useClass: TmdbActorSource },
    { provide: LEADERBOARDS, useClass: RedisLeaderboards },
    { provide: MOVIE_ENRICHER, useClass: TmdbMovieEnricher },

    { provide: MOVIE_LOCATOR, useClass: MovieLocator },
    MovieIngestService,
    { provide: MOVIE_INGEST, useExisting: MovieIngestService },
    MovieSyncCronService,
    MovieViewJob,
    ActorSyncService,
    ActorSyncJob,
    { provide: BILINGUAL_MOVIES, useClass: BilingualCacheService },
    MovieCacheService,
    { provide: MOVIE_CACHE, useExisting: MovieCacheService },
    { provide: TEXT_EMBEDDER, useClass: GeminiEmbeddingService },
    { provide: MOVIE_VECTORS, useClass: QdrantService },
  ],
  exports: [
    MOVIE_CATALOG_READER,
    MOVIE_CATALOG_WRITER,
    MOVIE_ENRICHER,
    MOVIE_METADATA,
    LEADERBOARDS,
    MOVIE_LOCATOR,
    MOVIE_INGEST,
    BILINGUAL_MOVIES,
    MOVIE_CACHE,
    TEXT_EMBEDDER,
    MOVIE_VECTORS,
  ],
})
export class MovieModule {}
