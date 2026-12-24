import {
  Injectable,
  Inject,
  Optional,
  BadRequestException,
} from '@nestjs/common';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { Movie, MOVIE_CATALOG_READER, MovieCatalogReaderPort } from '../../domain';
import * as dayjs from 'dayjs';
import * as isoWeek from 'dayjs/plugin/isoWeek';

dayjs.extend(isoWeek);

export type TopTimeframe = 'daily' | 'weekly' | 'monthly';

export interface MovieCardDto {
  id: string;
  externalId?: string | null;
  title: string;
  originalTitle?: string | null;
  slug?: string | null;
  mediaType: string;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  logoUrl?: string | null;
  rating?: number | null;
  releaseDate?: Date | null;
  quality?: string | null;
  lang?: string | null;
  episodeCurrent?: string | null;
  duration?: number | null;
  genres: string[];
  viewCount: number;
  isBilingual?: boolean;
  isExclusive?: boolean;
}

const toCard = (m: Movie): MovieCardDto => ({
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
});

@Injectable()
export class GetTopMoviesUseCase {
  constructor(
    @Inject(MOVIE_CATALOG_READER) private readonly movies: MovieCatalogReaderPort,
    @Optional() @Inject(UPSTASH_REDIS_CLIENT) private readonly redis?: Redis,
  ) {}

  async execute(
    timeframe: TopTimeframe,
    limit: number = 10,
  ): Promise<MovieCardDto[]> {
    if (!this.redis) {
      // Fallback: If Redis is missing, return top movies by all-time views
      return (await this.movies.listTop(limit)).map(toCard);
    }

    const now = dayjs();
    let redisKey = '';

    switch (timeframe) {
      case 'daily':
        redisKey = `leaderboard:daily:${now.format('YYYY-MM-DD')}`;
        break;
      case 'weekly':
        redisKey = `leaderboard:weekly:${now.format('YYYY-[W]WW')}`;
        break;
      case 'monthly':
        redisKey = `leaderboard:monthly:${now.format('YYYY-MM')}`;
        break;
      default:
        throw new BadRequestException(
          'Invalid timeframe. Must be daily, weekly, or monthly.',
        );
    }

    // Get top movie IDs from ZSET
    const topIds = await this.redis.zrange(redisKey, 0, limit - 1, {
      rev: true,
    });

    if (!topIds || topIds.length === 0) {
      return [];
    }

    // Fetch movie details from DB
    // Reader returns the movies in the ranking order of the ZSET
    const orderedMovies = (await this.movies.findByIds(topIds as string[])).map(toCard);

    return orderedMovies;
  }
}
