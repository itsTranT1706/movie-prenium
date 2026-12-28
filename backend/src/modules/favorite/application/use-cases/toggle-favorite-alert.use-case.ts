import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { Result } from '@/shared/domain';
import { Alert, FAVORITE_REPOSITORY, FavoriteRepositoryPort } from '../../domain';
import { FavoriteDto } from '../dto/favorite.dto';
import { AddFavoriteUseCase } from './add-favorite.use-case';

export interface AlertState {
  on: boolean;
  /** The favourite itself went away with its last alert. */
  removed: boolean;
}

/** Flips an alert. Turning the last alert off also removes the favourite, turning one on creates it. */
@Injectable()
export class ToggleFavoriteAlertUseCase {
  constructor(
    @Inject(FAVORITE_REPOSITORY) private readonly favorites: FavoriteRepositoryPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
    private readonly addFavorite: AddFavoriteUseCase,
  ) {}

  async execute(userId: string, movieId: string, alert: Alert, hint: FavoriteDto = {}): Promise<Result<AlertState>> {
    const movie = await this.movies.find(movieId);
    const favorite = movie && (await this.favorites.findByUserAndMovie(userId, movie.id));
    if (!favorite) {
      if (!hint.movieData) {
        return Result.fail(new Error('Phim chưa được thêm vào danh sách và không có thông tin chi tiết.'));
      }
      const added = await this.addFavorite.execute(userId, movieId, hint, alert);
      return added.isFailure ? Result.fail(added.error) : Result.ok({ on: true, removed: false });
    }
    const other: Alert = alert === 'notifyOnNewEpisode' ? 'notifyWhenAvailable' : 'notifyOnNewEpisode';
    if (favorite[alert] && !favorite[other]) {
      await this.favorites.delete(userId, movie.id);
      return Result.ok({ on: false, removed: true });
    }
    const on = !favorite[alert];
    // Asking again starts the wait for the release over.
    const waitAgain = on && alert === 'notifyWhenAvailable';
    await this.favorites.update(favorite.id, { [alert]: on, ...(waitAgain && { availabilityStatus: 'PENDING' }) });
    return Result.ok({ on, removed: false });
  }
}
