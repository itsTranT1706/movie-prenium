import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { Result } from '@/shared/domain';
import { Alert, Favorite, FAVORITE_REPOSITORY, FavoriteRepositoryPort } from '../../domain';
import { FavoriteDto } from '../dto/favorite.dto';

@Injectable()
export class AddFavoriteUseCase {
  constructor(
    @Inject(FAVORITE_REPOSITORY) private readonly favorites: FavoriteRepositoryPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
  ) {}

  async execute(userId: string, movieId: string, hint: FavoriteDto = {}, alert?: Alert): Promise<Result<Favorite>> {
    const movie = await this.movies.find(movieId, hint.externalId, hint.movieData?.slug);
    if (!movie) return Result.fail(new Error('Movie not found.'));
    const favorite = await this.favorites.create(userId, movie.id, alert);
    return favorite ? Result.ok(favorite) : Result.fail(new Error('Movie already in favorites'));
  }
}
