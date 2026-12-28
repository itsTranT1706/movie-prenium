import { Module } from '@nestjs/common';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import {
  AddFavoriteUseCase,
  GetUserFavoritesUseCase,
  RemoveFavoriteUseCase,
  ToggleFavoriteAlertUseCase,
} from '../application';
import { FAVORITE_REPOSITORY } from '../domain';
import { PrismaFavoriteRepository } from './adapters/prisma-favorite.repository';
import { FavoriteController } from './controllers/favorite.controller';

@Module({
  imports: [MovieModule],
  controllers: [FavoriteController],
  providers: [
    GetUserFavoritesUseCase,
    AddFavoriteUseCase,
    RemoveFavoriteUseCase,
    ToggleFavoriteAlertUseCase,
    { provide: FAVORITE_REPOSITORY, useClass: PrismaFavoriteRepository },
  ],
})
export class FavoriteModule {}
