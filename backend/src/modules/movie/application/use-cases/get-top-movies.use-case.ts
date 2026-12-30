import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  LEADERBOARDS,
  LeaderboardsPort,
  Movie,
  MOVIE_CATALOG_READER,
  MovieCatalogReaderPort,
  TOP_TIMEFRAMES,
  TopTimeframe,
} from '../../domain';

const toCard = (m: Movie) => ({
  id: m.id,
  externalId: m.externalId ?? null,
  title: m.title,
  originalTitle: m.originalTitle ?? null,
  slug: m.slug ?? null,
  mediaType: m.mediaType === 'tv' ? 'TV' : 'MOVIE',
  posterUrl: m.posterUrl ?? null,
  backdropUrl: m.backdropUrl ?? null,
  logoUrl: m.logoUrl ?? null,
  rating: m.rating ?? null,
  releaseDate: m.releaseDate ?? null,
  quality: m.quality ?? null,
  lang: m.lang ?? null,
  episodeCurrent: m.episodeCurrent ?? null,
  duration: m.duration ?? null,
  genres: m.genres,
  viewCount: m.viewCount,
  isBilingual: m.isBilingual,
  isExclusive: m.isExclusive,
  info: m.info,
});
export type TopMovie = ReturnType<typeof toCard>;

/** The most watched movies of today, this week or this month. */
@Injectable()
export class GetTopMoviesUseCase {
  constructor(
    @Inject(MOVIE_CATALOG_READER) private readonly movies: MovieCatalogReaderPort,
    @Inject(LEADERBOARDS) private readonly leaderboards: LeaderboardsPort,
  ) {}

  async execute(timeframe: TopTimeframe, limit = 10): Promise<TopMovie[]> {
    if (!TOP_TIMEFRAMES.includes(timeframe)) {
      throw new BadRequestException('Invalid timeframe. Must be daily, weekly, or monthly.');
    }
    const ids = await this.leaderboards.top(timeframe, limit);
    // The reader keeps the order of the ids, which is the ranking.
    return ids.length ? (await this.movies.findByIds(ids)).map(toCard) : [];
  }
}
