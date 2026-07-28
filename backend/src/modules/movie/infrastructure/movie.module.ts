import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ImageModule } from '@/modules/image/image.module';
import { PrismaService } from '@/shared/infrastructure/prisma';
import {
  MOVIE_REPOSITORY,
  MOVIE_PROVIDER,
  REACTION_REPOSITORY,
  ACTOR_REPOSITORY,
  PRODUCTION_COMPANY_REPOSITORY,
  MOVIE_SYNC_PORT,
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
  PrismaMovieRepository,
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
import { MovieCatalogJob } from './services/movie-catalog.job';
import { MovieViewJob } from './services/movie-view.job';
import { ActorSyncService } from './services/actor-sync.service';
import { BilingualCacheService } from './services/bilingual-cache.service';
import { MovieCacheService } from './services/movie-cache.service';
import { MovieSaveQueue } from './services/movie-save-queue.service';
import { GeminiEmbeddingService } from './services/gemini-embedding.service';
import { QdrantService } from './services/qdrant.service';
import { MovieController, MovieReactionController } from './controllers';
import { MovieCatalogJobController } from './controllers/movie-catalog-job.controller';

@Module({
  imports: [HttpModule, ImageModule],
  controllers: [
    MovieController,
    MovieReactionController,
    MovieCatalogJobController,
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
      provide: MOVIE_REPOSITORY,
      useClass: PrismaMovieRepository,
    },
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

    // Background Catalog Sync Job
    MovieCatalogJob,

    // Background View Sync Job
    MovieViewJob,

    // Bilingual Cache
    BilingualCacheService,

    // Movie Cache Service
    MovieCacheService,

    // Movie Save Queue
    MovieSaveQueue,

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
    MOVIE_REPOSITORY,
    MOVIE_PROVIDER,
    KKPhimMovieProvider,
    TMDBMovieProvider,
    StreamingProviderRegistry,
    REACTION_REPOSITORY,
    MovieSyncCronService,
    ActorSyncService,
    MovieCatalogJob,
    BilingualCacheService,
    MovieSyncService,
    MOVIE_SYNC_PORT,
    QdrantService,
  ],
})
export class MovieModule {}
