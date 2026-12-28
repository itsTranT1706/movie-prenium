import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import {
  Milestone,
  milestoneOf,
  Progress,
  PROGRESS_STORE,
  ProgressStorePort,
  WATCH_HISTORY_REPOSITORY,
  WatchHistoryRepositoryPort,
} from '../../domain';
import { ProgressDto } from '../dto/watch-history.dto';
import { SaveProgressUseCase } from './save-progress.use-case';

/** Called every few seconds while a movie plays. */
@Injectable()
export class ReportProgressUseCase {
  constructor(
    @Inject(WATCH_HISTORY_REPOSITORY) private readonly history: WatchHistoryRepositoryPort,
    @Inject(PROGRESS_STORE) private readonly store: ProgressStorePort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
    private readonly saveProgress: SaveProgressUseCase,
  ) {}

  /** Returns the movie and what this position reached that the one before had not. */
  async execute(userId: string, dto: ProgressDto): Promise<{ movieId: string; reached: Milestone | null }> {
    const movie = await this.movies.find(dto.movieId);
    if (!movie) throw new NotFoundException('Movie not found');
    const progress: Progress = {
      userId,
      movieId: movie.id,
      episodeNumber: dto.episodeNumber ?? null,
      watchedTime: dto.watchedTime,
      duration: dto.duration,
      serverName: dto.serverName || null,
      serverDisplayName: dto.serverDisplayName || null,
      lastWatchedAt: new Date().toISOString(),
    };
    const [before] = await this.store.find([progress]);
    const stored = dto.flush === true;
    if (stored) await this.saveProgress.execute([progress]);
    await this.store.save(progress, { stored });
    const state = (await this.history.findMovieStates([movie.id])).get(movie.id);
    const now = state && milestoneOf(progress, state);
    const reached = now && now !== (before && milestoneOf(before, state)) ? now : null;
    return { movieId: movie.id, reached };
  }
}
