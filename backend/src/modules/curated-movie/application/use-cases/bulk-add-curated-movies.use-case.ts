import { Inject, Injectable } from '@nestjs/common';
import { CURATED_MOVIE_REPOSITORY, CuratedMovie, CuratedMovieRepositoryPort } from '../../domain';
import { AddCuratedMovieDto } from '../dto/curated-movie.dto';
import { AddCuratedMovieUseCase } from './add-curated-movie.use-case';

/** Adds many to one list, after those already in it. Movies the list has are skipped. */
@Injectable()
export class BulkAddCuratedMoviesUseCase {
  constructor(
    @Inject(CURATED_MOVIE_REPOSITORY) private readonly entries: CuratedMovieRepositoryPort,
    private readonly addMovie: AddCuratedMovieUseCase,
  ) {}

  async execute(items: AddCuratedMovieDto[]) {
    const listKey = items[0]?.listKey;
    if (!listKey) return { added: [], addedCount: 0, skippedCount: 0 };
    let order = await this.entries.nextOrder(listKey);
    const added: CuratedMovie[] = [];
    for (const item of items) {
      if (!item.externalId && !item.slug) continue;
      const result = await this.addMovie.execute({ ...item, listKey, order });
      if (result.isFailure) continue;
      added.push(result.value);
      order++;
    }
    return { added, addedCount: added.length, skippedCount: items.length - added.length };
  }
}
