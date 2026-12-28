import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Report, REPORT_REPOSITORY, ReportRepositoryPort, ReportStatus } from '../../domain';

@Injectable()
export class UpdateReportStatusUseCase {
  constructor(@Inject(REPORT_REPOSITORY) private readonly reports: ReportRepositoryPort) {}

  async execute(id: string, status: ReportStatus): Promise<Report> {
    const report = await this.reports.updateStatus(id, status);
    if (!report) throw new NotFoundException('Report not found');
    return report;
  }
}
