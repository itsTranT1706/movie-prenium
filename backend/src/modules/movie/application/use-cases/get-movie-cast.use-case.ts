import { Injectable, Inject, Logger } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { MOVIE_CATALOG_READER, MovieCatalogReaderPort } from '../../domain';
import { MovieCastDTO } from '../dtos/movie-cast.dto';

/** Reads the stored cast of a movie through the reader port. No provider calls, no writes. */
@Injectable()
export class GetMovieCastUseCase {
  private readonly logger = new Logger(GetMovieCastUseCase.name);

  constructor(@Inject(MOVIE_CATALOG_READER) private readonly reader: MovieCatalogReaderPort) {}

  async execute(movieId: string): Promise<Result<MovieCastDTO[]>> {
    try {
      const cast = await this.reader.getCast(movieId);
      return Result.ok(
        cast.map(
          (c) =>
            new MovieCastDTO({
              id: c.id,
              name: c.name,
              originalName: c.originalName,
              character: c.character,
              profileUrl: c.profileUrl,
              order: c.order,
            }),
        ),
      );
    } catch (error) {
      this.logger.error(`Failed to get cast for movie ${movieId}: ${(error as Error).message}`);
      return Result.fail(error as Error);
    }
  }
}
