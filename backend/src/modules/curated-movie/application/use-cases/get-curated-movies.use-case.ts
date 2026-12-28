import { Inject, Injectable } from '@nestjs/common';
import { CURATED_MOVIE_REPOSITORY, CuratedMovieRepositoryPort } from '../../domain';

@Injectable()
export class GetCuratedMoviesUseCase {
  constructor(@Inject(CURATED_MOVIE_REPOSITORY) private readonly entries: CuratedMovieRepositoryPort) {}

  async execute(listKey: string, options: { activeOnly: boolean; page?: number; limit?: number }) {
    const { items, total } = await this.entries.findByListKey(listKey.trim(), options);
    return { items, total, totalPages: options.limit ? Math.ceil(total / options.limit) : 1 };
  }
}
