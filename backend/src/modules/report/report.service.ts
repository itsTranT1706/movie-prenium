import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { CreateReportDto } from './dto/create-report.dto';
import { UpdateReportStatusDto } from './dto/update-report-status.dto';

@Injectable()
export class ReportService {
  constructor(private readonly prisma: PrismaService) {}

  async createReport(userId: string, createReportDto: CreateReportDto) {
    // Clean up the movieId in case the frontend sent the URL ID (slug.tmdb.hash) instead of the UUID
    let searchId = createReportDto.movieId;
    if (searchId.includes('.tmdb.')) {
      searchId = searchId.split('.tmdb.')[0];
    }

    const movie = await this.prisma.movie.findFirst({
      where: {
        OR: [{ id: searchId }, { slug: searchId }, { externalId: searchId }],
      },
    });

    if (!movie) {
      throw new NotFoundException('Movie not found');
    }

    return this.prisma.movieReport.create({
      data: {
        userId,
        movieId: movie.id,
        episodeId: createReportDto.episodeId,
        reason: createReportDto.reason,
        details: createReportDto.details,
      },
    });
  }

  async findAll(skip?: number, take?: number) {
    const [reports, total] = await Promise.all([
      this.prisma.movieReport.findMany({
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, name: true, email: true },
          },
          movie: {
            select: { id: true, title: true },
          },
        },
      }),
      this.prisma.movieReport.count(),
    ]);

    return { reports, total };
  }

  async updateStatus(id: string, updateDto: UpdateReportStatusDto) {
    const report = await this.prisma.movieReport.findUnique({
      where: { id },
    });

    if (!report) {
      throw new NotFoundException('Report not found');
    }

    return this.prisma.movieReport.update({
      where: { id },
      data: { status: updateDto.status },
    });
  }

  async remove(id: string) {
    const report = await this.prisma.movieReport.findUnique({
      where: { id },
    });

    if (!report) {
      throw new NotFoundException('Report not found');
    }

    return this.prisma.movieReport.delete({
      where: { id },
    });
  }
}
