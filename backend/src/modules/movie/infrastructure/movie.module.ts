import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { PrismaService } from '@/shared/infrastructure/prisma';
import {
  MOVIE_REPOSITORY,
  MOVIE_PROVIDER,
  REACTION_REPOSITORY,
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
} from '../application';
import {
  PrismaMovieRepository,
  KKPhimMovieProvider,
  TMDBMovieProvider,
  KKPhimStreamingAdapter,
  StreamingProviderRegistry,
  PrismaReactionRepository,
} from './adapters';
import { MovieSyncCronService } from './services/movie-sync.cron';
import { MovieCatalogJob } from './services/movie-catalog.job';
import { ActorSyncService } from './services/actor-sync.service';
import { MovieController, MovieReactionController } from './controllers';
import { MovieCatalogJobController } from './controllers/movie-catalog-job.controller';

@Module({
  imports: [HttpModule],
  controllers: [MovieController, MovieReactionController, MovieCatalogJobController],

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

    // Repository binding (Port -> Adapter)
    {
      provide: MOVIE_REPOSITORY,
      useClass: PrismaMovieRepository,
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
  ],
})
export class MovieModule {}
