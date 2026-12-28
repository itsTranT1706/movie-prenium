import { Inject, Injectable } from '@nestjs/common';
import { VIEW_EVENT_REPOSITORY, ViewEventRepositoryPort } from '@/modules/analytics/domain';
import {
  isFinished,
  newestPerMovie,
  Progress,
  WATCH_HISTORY_REPOSITORY,
  WatchHistoryRepositoryPort,
} from '../../domain';

/** Writes reported positions to the database and works out which movies they finish. */
@Injectable()
export class SaveProgressUseCase {
  constructor(
    @Inject(WATCH_HISTORY_REPOSITORY) private readonly history: WatchHistoryRepositoryPort,
    @Inject(VIEW_EVENT_REPOSITORY) private readonly views: ViewEventRepositoryPort,
  ) {}

  async execute(batch: Progress[]): Promise<void> {
    const states = await this.history.findMovieStates(batch.map((item) => item.movieId));
    const known = newestPerMovie(batch).flatMap((item) => {
      const movie = states.get(item.movieId);
      return movie ? [{ ...item, completed: isFinished(item, movie) }] : [];
    });
    if (!known.length) return;
    await this.history.saveProgress(known);
    await this.views.updateProgress(batch);
  }
}
