import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { NewReport, Report, ReportDetails, ReportRepositoryPort, ReportStatus } from '../../domain';

@Injectable()
export class PrismaReportRepository implements ReportRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  create(data: NewReport): Promise<Report> {
    return this.prisma.movieReport.create({ data });
  }

  async findPage(skip: number, take: number): Promise<{ reports: ReportDetails[]; total: number }> {
    const [reports, total] = await Promise.all([
      this.prisma.movieReport.findMany({
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          movie: { select: { id: true, title: true } },
        },
      }),
      this.prisma.movieReport.count(),
    ]);
    return { reports, total };
  }

  async updateStatus(id: string, status: ReportStatus): Promise<Report | null> {
    const [report] = await this.prisma.movieReport.updateManyAndReturn({ where: { id }, data: { status } });
    return report ?? null;
  }

  async delete(id: string): Promise<Report | null> {
    const report = await this.prisma.movieReport.findUnique({ where: { id } });
    if (report) await this.prisma.movieReport.deleteMany({ where: { id } });
    return report;
  }
}
