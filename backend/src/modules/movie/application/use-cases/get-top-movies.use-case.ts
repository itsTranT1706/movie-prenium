import {
  Injectable,
  Inject,
  Optional,
  BadRequestException,
} from '@nestjs/common';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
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
}

@Injectable()
export class GetTopMoviesUseCase {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() @Inject(UPSTASH_REDIS_CLIENT) private readonly redis?: Redis,
  ) {}

  async execute(
    timeframe: TopTimeframe,
    limit: number = 10,
  ): Promise<MovieCardDto[]> {
    if (!this.redis) {
      // Fallback: If Redis is missing, return top movies by all-time views
      const movies = await this.prisma.movie.findMany({
        orderBy: { viewCount: 'desc' },
        take: limit,
        select: {
          id: true,
          externalId: true,
          title: true,
          originalTitle: true,
          slug: true,
          mediaType: true,
          posterUrl: true,
          backdropUrl: true,
          logoUrl: true,
          rating: true,
          releaseDate: true,
          quality: true,
          lang: true,
          episodeCurrent: true,
          duration: true,
          genres: true,
          viewCount: true,
          isBilingual: true,
        },
      });
      return movies as MovieCardDto[];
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
    const movies = await this.prisma.movie.findMany({
      where: {
        id: {
          in: topIds as string[],
        },
      },
      select: {
        id: true,
        externalId: true,
        title: true,
        originalTitle: true,
        slug: true,
        mediaType: true,
        posterUrl: true,
        backdropUrl: true,
        logoUrl: true,
        rating: true,
        releaseDate: true,
        quality: true,
        lang: true,
        episodeCurrent: true,
        duration: true,
        genres: true,
        viewCount: true,
        isBilingual: true,
      },
    });

    // Reorder movies to match the Redis ZSET ranking order
    // findMany doesn't guarantee the order of 'IN' array
    const orderedMovies = (topIds as string[])
      .map((id) => movies.find((m) => m.id === id))
      .filter(Boolean) as MovieCardDto[];

    return orderedMovies;
  }
}
