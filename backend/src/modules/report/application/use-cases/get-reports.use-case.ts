import { Inject, Injectable } from '@nestjs/common';
import { REPORT_REPOSITORY, ReportRepositoryPort } from '../../domain';

@Injectable()
export class GetReportsUseCase {
  constructor(@Inject(REPORT_REPOSITORY) private readonly reports: ReportRepositoryPort) {}

  execute(skip: number, take: number) {
    return this.reports.findPage(skip, take);
  }
}
