import { Module } from '@nestjs/common';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import {
  AddMovieToWatchlistUseCase,
  CreateWatchlistUseCase,
  DeleteWatchlistUseCase,
  GetUserWatchlistsUseCase,
  GetWatchlistDetailsUseCase,
  GetWatchlistsContainingMovieUseCase,
  RemoveMovieFromWatchlistUseCase,
  UpdateWatchlistUseCase,
} from '../application';
import { WATCHLIST_REPOSITORY } from '../domain';
import { PrismaWatchlistRepository } from './adapters/prisma-watchlist.repository';
import { WatchlistController } from './controllers/watchlist.controller';

@Module({
  imports: [MovieModule],
  controllers: [WatchlistController],
  providers: [
    GetUserWatchlistsUseCase,
    GetWatchlistDetailsUseCase,
    GetWatchlistsContainingMovieUseCase,
    CreateWatchlistUseCase,
    UpdateWatchlistUseCase,
    DeleteWatchlistUseCase,
    AddMovieToWatchlistUseCase,
    RemoveMovieFromWatchlistUseCase,
    { provide: WATCHLIST_REPOSITORY, useClass: PrismaWatchlistRepository },
  ],
})
export class WatchlistModule {}
