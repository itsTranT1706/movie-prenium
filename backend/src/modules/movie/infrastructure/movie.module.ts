import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ImageModule } from '@/modules/image/image.module';
import { PrismaService } from '@/shared/infrastructure/prisma';
import {
  MOVIE_PROVIDER,
  REACTION_REPOSITORY,
  ACTOR_REPOSITORY,
  PRODUCTION_COMPANY_REPOSITORY,
  MOVIE_SYNC_PORT,
  MOVIE_CATALOG_READER,
  MOVIE_CATALOG_WRITER,
  MOVIE_SOURCE,
  MOVIE_ENRICHER,
  VIEW_COUNTER,
  ACTOR_MOVIE_MATCHER,
} from '../domain';
import {
  SearchMoviesUseCase,
  GetMovieStreamsUseCase,
  GetMovieDetailsUseCase,
  FilterMoviesUseCase,
  ReactToMovieUseCase,
  GetReactionStatsUseCase,
  GetMovieCastUseCase,
  GetMoviesByActorUseCase,
  GetActorProfileUseCase,
  GetMovieCollectionUseCase,
  UnifiedSearchUseCase,
  GetTopMoviesUseCase,
} from '../application';
import {
  KKPhimMovieProvider,
  TMDBMovieProvider,
  KKPhimStreamingAdapter,
  StreamingProviderRegistry,
  PrismaReactionRepository,
} from './adapters';
import { PrismaActorRepository } from './repositories/prisma-actor.repository';
import { PrismaProductionCompanyRepository } from './repositories/prisma-production-company.repository';
import { MovieSyncService } from './services/movie-sync.service';
import { MovieSyncCronService } from './services/movie-sync.cron';
import { MovieIngestService } from './services/movie-ingest.service';
import { PrismaMovieCatalog } from './adapters/prisma-movie-catalog';
import { PrismaViewCounter } from './adapters/prisma-view-counter';
import { PrismaActorMovieMatcher } from './repositories/prisma-actor-movie-matcher';
import { KkphimMovieSource } from './adapters/kkphim-movie-source';
import { TmdbMovieEnricher } from './adapters/tmdb-movie-enricher';
import { MovieViewJob } from './services/movie-view.job';
import { ActorSyncService } from './services/actor-sync.service';
import { ActorSyncJob } from './services/actor-sync.job';
import { BilingualCacheService } from './services/bilingual-cache.service';
import { MovieCacheService } from './services/movie-cache.service';
import { GeminiEmbeddingService } from './services/gemini-embedding.service';
import { QdrantService } from './services/qdrant.service';
import { AdminActorController, MovieController, MovieReactionController } from './controllers';

@Module({
  imports: [HttpModule, ImageModule],
  controllers: [
    MovieController,
    MovieReactionController,
    AdminActorController,
  ],

  providers: [
    PrismaService,
    // Use Cases
    SearchMoviesUseCase,
    GetMovieStreamsUseCase,
    GetMovieDetailsUseCase,
    FilterMoviesUseCase,
    GetMovieCastUseCase,
    GetMoviesByActorUseCase,
    GetActorProfileUseCase,
    GetMovieCollectionUseCase,
    UnifiedSearchUseCase,
    GetTopMoviesUseCase,

    // Repository binding (Port -> Adapter)
    {
      provide: ACTOR_REPOSITORY,
      useClass: PrismaActorRepository,
    },
    {
      provide: PRODUCTION_COMPANY_REPOSITORY,
      useClass: PrismaProductionCompanyRepository,
    },

    // Movie Provider - KKPhim as primary metadata source
    KKPhimMovieProvider,
    {
      provide: MOVIE_PROVIDER,
      useExisting: KKPhimMovieProvider,
    },

    // TMDB Provider - used for enrichment (images, cast, collections)
    TMDBMovieProvider,

    // Streaming Providers
    KKPhimStreamingAdapter,

    // Provider Registry - collects all streaming providers
    StreamingProviderRegistry,

    // Reaction implementation
    ReactToMovieUseCase,
    GetReactionStatsUseCase,
    {
      provide: REACTION_REPOSITORY,
      useClass: PrismaReactionRepository,
    },

    // Cron Services
    MovieSyncCronService,

    // Actor Sync Service
    ActorSyncService,
    ActorSyncJob,

    // Movie catalog behind ports: swap the `useExisting` targets to move the store (e.g. to Directus) or a source.
    PrismaMovieCatalog,
    { provide: MOVIE_CATALOG_READER, useExisting: PrismaMovieCatalog },
    { provide: MOVIE_CATALOG_WRITER, useExisting: PrismaMovieCatalog },
    { provide: VIEW_COUNTER, useClass: PrismaViewCounter },
    { provide: ACTOR_MOVIE_MATCHER, useClass: PrismaActorMovieMatcher },
    KkphimMovieSource,
    { provide: MOVIE_SOURCE, useExisting: KkphimMovieSource },
    TmdbMovieEnricher,
    { provide: MOVIE_ENRICHER, useExisting: TmdbMovieEnricher },

    // The only writer of movies (used by the sync cron)
    MovieIngestService,

    // Background View Sync Job
    MovieViewJob,

    // Bilingual Cache
    BilingualCacheService,

    // Movie Cache Service
    MovieCacheService,

    // Movie Sync Service
    MovieSyncService,
    {
      provide: MOVIE_SYNC_PORT,
      useExisting: MovieSyncService,
    },

    GeminiEmbeddingService,
    QdrantService,
  ],
  exports: [
    MOVIE_PROVIDER,
    KKPhimMovieProvider,
    TMDBMovieProvider,
    StreamingProviderRegistry,
    REACTION_REPOSITORY,
    MovieSyncCronService,
    ActorSyncService,
    BilingualCacheService,
    MovieSyncService,
    MOVIE_SYNC_PORT,
    MOVIE_CATALOG_READER,
    MOVIE_CATALOG_WRITER,
    MovieCacheService,
    GeminiEmbeddingService,
    QdrantService,
  ],
})
export class MovieModule {}
