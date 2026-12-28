import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Report, REPORT_REPOSITORY, ReportRepositoryPort } from '../../domain';

@Injectable()
export class DeleteReportUseCase {
  constructor(@Inject(REPORT_REPOSITORY) private readonly reports: ReportRepositoryPort) {}

  async execute(id: string): Promise<Report> {
    const report = await this.reports.delete(id);
    if (!report) throw new NotFoundException('Report not found');
    return report;
  }
}
