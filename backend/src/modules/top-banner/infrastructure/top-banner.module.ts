import { Module } from '@nestjs/common';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import {
  CreateTopBannerUseCase,
  DeleteTopBannerUseCase,
  GetTopBannersUseCase,
  RefreshTopBannerUseCase,
  ReorderTopBannersUseCase,
  UpdateTopBannerUseCase,
} from '../application';
import { TOP_BANNER_REPOSITORY } from '../domain';
import { PrismaTopBannerRepository } from './adapters/prisma-top-banner.repository';
import { TopBannerController } from './controllers/top-banner.controller';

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
    { provide: TOP_BANNER_REPOSITORY, useClass: PrismaTopBannerRepository },
  ],
})
export class TopBannerModule {}
