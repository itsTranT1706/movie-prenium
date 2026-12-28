import { Module } from '@nestjs/common';
import { MovieModule } from '@/modules/movie/infrastructure/movie.module';
import { CreateReportUseCase, DeleteReportUseCase, GetReportsUseCase, UpdateReportStatusUseCase } from '../application';
import { REPORT_REPOSITORY } from '../domain';
import { PrismaReportRepository } from './adapters/prisma-report.repository';
import { ReportController } from './controllers/report.controller';

@Module({
  imports: [MovieModule],
  controllers: [ReportController],
  providers: [
    CreateReportUseCase,
    GetReportsUseCase,
    UpdateReportStatusUseCase,
    DeleteReportUseCase,
    { provide: REPORT_REPOSITORY, useClass: PrismaReportRepository },
  ],
})
export class ReportModule {}
