import { Inject, Injectable } from '@nestjs/common';
import { CURATED_MOVIE_REPOSITORY, CuratedMovieRepositoryPort } from '../../domain';

@Injectable()
export class DeleteCuratedMoviesUseCase {
  constructor(@Inject(CURATED_MOVIE_REPOSITORY) private readonly entries: CuratedMovieRepositoryPort) {}

  /** How many were there to delete. */
  execute(ids: string[]): Promise<number> {
    return this.entries.deleteMany(ids);
  }
}
