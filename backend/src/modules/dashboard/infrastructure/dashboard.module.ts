import { Module } from '@nestjs/common';
import { GetOverviewUseCase } from '../application';
import { OVERVIEW_REPOSITORY } from '../domain';
import { PrismaOverviewRepository } from './adapters/prisma-overview.repository';
import { DashboardController } from './controllers/dashboard.controller';

@Module({
  controllers: [DashboardController],
  providers: [GetOverviewUseCase, { provide: OVERVIEW_REPOSITORY, useClass: PrismaOverviewRepository }],
})
export class DashboardModule {}
