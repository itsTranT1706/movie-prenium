import { Injectable, Inject, Logger } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import {
  MOVIE_REPOSITORY,
  MovieRepositoryPort,
  MovieSyncPort,
} from '../../domain';
import { KKPhimMovieProvider } from '../adapters';

@Injectable()
export class MovieSyncService implements MovieSyncPort {
  private readonly logger = new Logger(MovieSyncService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly kkphimProvider: KKPhimMovieProvider,
    @Inject(MOVIE_REPOSITORY)
    private readonly movieRepository: MovieRepositoryPort,
  ) {}

  async syncBySlug(slug: string): Promise<string | null> {
    if (!slug) return null;

    // Check if movie exists in DB
    const existing = await this.prisma.movie.findFirst({ where: { slug } });
    if (existing) {
      this.logger.debug(`Movie already exists: ${slug} (${existing.id})`);
      return existing.id;
    }

    // Fetch from KKPhim
    this.logger.log(`Fetching movie from KKPhim: ${slug}`);
    const movie = await this.kkphimProvider.getMovieDetails(slug);
    if (!movie) {
      this.logger.warn(`Movie not found on KKPhim: ${slug}`);
      return null;
    }

    // Save to movies table
    const saved = await this.movieRepository.save(movie);
    this.logger.log(`Saved new movie to DB: ${saved.title} (${saved.id})`);
    return saved.id;
  }
}
