import type { NewReport, Report, ReportDetails, ReportStatus } from '../entities/report.entity';

export interface ReportRepositoryPort {
  create(report: NewReport): Promise<Report>;
  /** Newest first. */
  findPage(skip: number, take: number): Promise<{ reports: ReportDetails[]; total: number }>;
  /** Null when there is no such report. */
  updateStatus(id: string, status: ReportStatus): Promise<Report | null>;
  /** The report that was removed, or null. */
  delete(id: string): Promise<Report | null>;
}

export const REPORT_REPOSITORY = Symbol('REPORT_REPOSITORY');
