import { Injectable, Inject, Logger } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { MovieRepositoryPort, MOVIE_REPOSITORY } from '../../domain';
import { MovieCastDTO } from '../dtos/movie-cast.dto';
import { PrismaService } from '@/shared/infrastructure/prisma';

/** Reads the cast the sync cron stored on the movie row. Database only: no provider calls, no writes. */
@Injectable()
export class GetMovieCastUseCase {
  private readonly logger = new Logger(GetMovieCastUseCase.name);

  constructor(
    @Inject(MOVIE_REPOSITORY)
    private readonly movieRepository: MovieRepositoryPort,
    private readonly prisma: PrismaService,
  ) {}

  async execute(movieId: string): Promise<Result<MovieCastDTO[]>> {
    try {
      const movie = /^\d+$/.test(movieId)
        ? await this.movieRepository.findByExternalId(movieId)
        : await this.movieRepository.findBySlug(movieId);
      if (!movie) return Result.ok([]);

      const row = await this.prisma.movie.findUnique({
        where: { id: movie.id },
        select: { castDetails: true, castNames: true },
      });
      if (!row) return Result.ok([]);

      if (Array.isArray(row.castDetails) && row.castDetails.length > 0) {
        return Result.ok(
          (row.castDetails as unknown as MovieCastDTO[]).map(
            (c, i) =>
              new MovieCastDTO({
                id: c.id,
                name: c.name,
                originalName: c.originalName ?? c.name,
                character: c.character ?? '',
                profileUrl: c.profileUrl ?? null,
                order: c.order ?? i,
              }),
          ),
        );
      }

      return Result.ok(this.buildFallbackCast(row.castNames ?? []));
    } catch (error) {
      this.logger.error(
        `Failed to get cast for movie ${movieId}: ${(error as Error).message}`,
      );
      return Result.fail(error as Error);
    }
  }

  private buildFallbackCast(names: string[]): MovieCastDTO[] {
    return names.map(
      (name, index) =>
        new MovieCastDTO({
          id: index,
          name,
          originalName: name,
          character: 'Actor',
          profileUrl: null,
          order: index,
        }),
    );
  }
}
