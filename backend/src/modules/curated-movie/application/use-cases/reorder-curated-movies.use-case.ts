import { Inject, Injectable } from '@nestjs/common';
import { CURATED_MOVIE_REPOSITORY, CuratedMovieRepositoryPort } from '../../domain';

@Injectable()
export class ReorderCuratedMoviesUseCase {
  constructor(@Inject(CURATED_MOVIE_REPOSITORY) private readonly entries: CuratedMovieRepositoryPort) {}

  execute(updates: { id: string; order: number }[]): Promise<void> {
    return this.entries.updateOrders(updates);
  }
}
