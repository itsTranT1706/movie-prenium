import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { Report, REPORT_REPOSITORY, ReportRepositoryPort } from '../../domain';
import { CreateReportDto } from '../dto/report.dto';

@Injectable()
export class CreateReportUseCase {
  constructor(
    @Inject(REPORT_REPOSITORY) private readonly reports: ReportRepositoryPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
  ) {}

  async execute(userId: string, dto: CreateReportDto): Promise<Report> {
    const movie = await this.movies.find(dto.movieId);
    if (!movie) throw new NotFoundException('Movie not found');
    return this.reports.create({ ...dto, userId, movieId: movie.id });
  }
}
