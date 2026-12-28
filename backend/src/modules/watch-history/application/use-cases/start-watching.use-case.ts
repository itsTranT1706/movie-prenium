import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ClientPlatform, VIEW_EVENT_REPOSITORY, ViewEventRepositoryPort } from '@/modules/analytics/domain';
import { LEADERBOARDS, LeaderboardsPort, MOVIE_LOCATOR, MovieLocatorPort } from '@/modules/movie/domain';
import { WATCH_HISTORY_REPOSITORY, WatchEntry, WatchHistoryRepositoryPort } from '../../domain';
import { StartWatchingDto } from '../dto/watch-history.dto';

/** Called when an episode opens. Opening the one already being watched is not another view. */
@Injectable()
export class StartWatchingUseCase {
  constructor(
    @Inject(WATCH_HISTORY_REPOSITORY) private readonly history: WatchHistoryRepositoryPort,
    @Inject(MOVIE_LOCATOR) private readonly movies: MovieLocatorPort,
    @Inject(VIEW_EVENT_REPOSITORY) private readonly views: ViewEventRepositoryPort,
    @Inject(LEADERBOARDS) private readonly leaderboards: LeaderboardsPort,
  ) {}

  async execute(userId: string, dto: StartWatchingDto, platform: ClientPlatform): Promise<WatchEntry> {
    const movie = await this.movies.find(dto.movieId);
    if (!movie) throw new NotFoundException('Movie not found');
    const { serverName, serverDisplayName } = dto;
    const episode = { userId, movieId: movie.id, episodeNumber: dto.episodeNumber ?? null };
    const before = await this.history.findEpisode(userId, movie.id);
    const entry = await this.history.open({ ...episode, serverName, serverDisplayName });
    if (before !== episode.episodeNumber) {
      await this.views.record({ ...episode, platform });
      await this.leaderboards.countView(movie.id);
    }
    return entry;
  }
}
