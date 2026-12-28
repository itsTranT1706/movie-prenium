import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { Result } from '@/shared/domain';
import { CURATED_MOVIE_REPOSITORY, CuratedMovie, CuratedMovieRepositoryPort } from '../../domain';
import { AddCuratedMovieDto } from '../dto/curated-movie.dto';

@Injectable()
export class AddCuratedMovieUseCase {
  constructor(
    @Inject(CURATED_MOVIE_REPOSITORY) private readonly entries: CuratedMovieRepositoryPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
  ) {}

  async execute({ slug, ...entry }: AddCuratedMovieDto): Promise<Result<CuratedMovie>> {
    const { listKey, externalId } = entry;
    const movieId = (await this.movies.find(slug, externalId))?.id;
    if (await this.entries.isInList(listKey, { externalId, movieId })) {
      return Result.fail(new Error(`Movie already exists in the ${listKey} list`));
    }
    return Result.ok(await this.entries.create({ ...entry, movieId }));
  }
}
