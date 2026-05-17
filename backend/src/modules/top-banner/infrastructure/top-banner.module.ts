import { Module } from '@nestjs/common';
import { TOP_BANNER_REPOSITORY } from '../domain';
import {
  GetTopBannersUseCase,
  CreateTopBannerUseCase,
  UpdateTopBannerUseCase,
  DeleteTopBannerUseCase,
  ReorderTopBannersUseCase,
  RefreshTopBannerUseCase,
} from '../application';
import { PrismaTopBannerRepository } from './adapters';
import { TopBannerController } from './controllers';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';

@Module({
  imports: [MovieModule],
  controllers: [TopBannerController],
  providers: [
    GetTopBannersUseCase,
    CreateTopBannerUseCase,
    UpdateTopBannerUseCase,
    DeleteTopBannerUseCase,
    ReorderTopBannersUseCase,
    RefreshTopBannerUseCase,
    {
      provide: TOP_BANNER_REPOSITORY,
      useClass: PrismaTopBannerRepository,
    },
  ],
  exports: [TOP_BANNER_REPOSITORY],
})
export class TopBannerModule {}
