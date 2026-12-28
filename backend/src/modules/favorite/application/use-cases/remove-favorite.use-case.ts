import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { Result } from '@/shared/domain';
import { FAVORITE_REPOSITORY, FavoriteRepositoryPort } from '../../domain';

@Injectable()
export class RemoveFavoriteUseCase {
  constructor(
    @Inject(FAVORITE_REPOSITORY) private readonly favorites: FavoriteRepositoryPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
  ) {}

  /** Returns the internal id of the movie that was removed. */
  async execute(userId: string, movieId: string): Promise<Result<string>> {
    const movie = await this.movies.find(movieId);
    if (!movie) return Result.fail(new Error('Movie not found'));
    const removed = await this.favorites.delete(userId, movie.id);
    return removed ? Result.ok(movie.id) : Result.fail(new Error('Movie not in favorites'));
  }
}
