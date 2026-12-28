import { Inject, Injectable } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { PROGRESS_STORE, ProgressStorePort, WATCH_HISTORY_REPOSITORY, WatchHistoryRepositoryPort } from '../../domain';
import { ForgetDto } from '../dto/watch-history.dto';

/** Without an episode the movie is forgotten altogether. */
@Injectable()
export class RemoveWatchHistoryUseCase {
  constructor(
    @Inject(WATCH_HISTORY_REPOSITORY) private readonly history: WatchHistoryRepositoryPort,
    @Inject(PROGRESS_STORE) private readonly store: ProgressStorePort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
  ) {}

  async execute(userId: string, dto: ForgetDto): Promise<void> {
    const movieId = (await this.movies.find(dto.movieId))?.id ?? dto.movieId;
    const only = dto.episodeNumber ?? undefined;
    // Positions first: otherwise the next flush would bring the entry back.
    for (const episodeNumber of await this.history.findEpisodes(userId, movieId, only)) {
      await this.store.forget({ userId, movieId, episodeNumber });
    }
    await this.history.delete(userId, movieId, only);
  }
}
