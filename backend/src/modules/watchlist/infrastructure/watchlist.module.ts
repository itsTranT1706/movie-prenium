import { Module } from '@nestjs/common';
import { WATCHLIST_REPOSITORY } from '../domain';
import {
  CreateWatchlistUseCase,
  UpdateWatchlistUseCase,
  DeleteWatchlistUseCase,
  GetUserWatchlistsUseCase,
  AddMovieToWatchlistUseCase,
  RemoveMovieFromWatchlistUseCase,
  GetWatchlistDetailsUseCase,
  GetWatchlistsContainingMovieUseCase,
} from '../application';
import { PrismaWatchlistRepository } from './adapters';
import { WatchlistController } from './controllers';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';

@Module({
  imports: [MovieModule],
  controllers: [WatchlistController],
  providers: [
    CreateWatchlistUseCase,
    UpdateWatchlistUseCase,
    DeleteWatchlistUseCase,
    GetUserWatchlistsUseCase,
    AddMovieToWatchlistUseCase,
    RemoveMovieFromWatchlistUseCase,
    GetWatchlistDetailsUseCase,
    GetWatchlistsContainingMovieUseCase,
    {
      provide: WATCHLIST_REPOSITORY,
      useClass: PrismaWatchlistRepository,
    },
  ],
  exports: [WATCHLIST_REPOSITORY],
})
export class WatchlistModule {}
