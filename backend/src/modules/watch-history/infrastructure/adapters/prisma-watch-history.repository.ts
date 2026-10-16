import { Injectable, Inject, Optional } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { WatchHistory, WatchHistoryRepository } from '../../domain';
import { Redis } from '@upstash/redis';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import * as dayjs from 'dayjs';
import * as isoWeek from 'dayjs/plugin/isoWeek';
import { withoutTmdbLink } from '@/shared/infrastructure/cdn/cdn.util';

dayjs.extend(isoWeek);

@Injectable()
export class PrismaWatchHistoryRepository implements WatchHistoryRepository {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() @Inject(UPSTASH_REDIS_CLIENT) private readonly redis?: Redis,
  ) {}

  async addOrUpdate(
    userId: string,
    movieId: string,
    episodeNumber?: number,
    serverName?: string,
    movieData?: any,
    serverDisplayName?: string,
  ): Promise<WatchHistory> {
    const episodeNum = episodeNumber !== undefined ? episodeNumber : null;

    console.log('💾 [Repository] Upserting watch history:', {
      userId,
      movieId,
      episodeNumber: episodeNum,
      serverName,
      serverDisplayName,
      hasMovieData: !!movieData,
    });

    try {
      let cleanSlug = movieId;
      if (movieId.includes('.tmdb.')) {
        cleanSlug = movieId.split('.tmdb.')[0];
      } else if (movieId.includes('.')) {
        cleanSlug = movieId.split('.')[0];
      }

      // Check if movie exists (resilient lookup to prevent duplicates)
      let movieExists = await this.prisma.movie.findFirst({
        where: {
          OR: [
            { id: movieId },
            { slug: movieId },
            { externalId: movieId },
            { slug: cleanSlug },
            { externalId: cleanSlug },
          ],
        },
      });

      let actualMovieId = movieExists ? movieExists.id : movieId; // Track the actual movie ID to use

      // If movie doesn't exist and we have movieData, create it
      if (!movieExists && movieData) {
        console.log(
          '⚠️ [Repository] Movie not found, creating from movieData...',
          {
            movieId,
            externalId: movieData.externalId,
            title: movieData.title,
          },
        );
        try {
          // Strictly validate externalId: must be numeric (TMDB ID)
          const rawExternalId = movieData.externalId || movieId;
          const isNumeric = /^\d+$/.test(String(rawExternalId));
          const validatedExternalId = isNumeric ? String(rawExternalId) : null;

          movieExists = await this.prisma.movie.create({
            data: {
              id: movieId,
              externalId: validatedExternalId,
              title: movieData.title || 'Unknown Movie',
              originalTitle: movieData.originalTitle,
              mediaType:
                movieData.mediaType?.toUpperCase() === 'TV' ? 'TV' : 'MOVIE',
              description: movieData.description,
              posterUrl: withoutTmdbLink(movieData.posterUrl),
              backdropUrl: withoutTmdbLink(movieData.backdropUrl),
              releaseDate: movieData.releaseDate
                ? new Date(movieData.releaseDate)
                : null,
              rating: movieData.rating,
              genres: movieData.genres || [],
              provider: movieData.provider || 'kkphim',
              status: movieData.status
                ? movieData.status === 'completed' ||
                  movieData.status === 'complete'
                  ? 'complete'
                  : 'ongoing'
                : /hoàn\s*tất|hoan\s*tat|full/i.test(
                      movieData.episodeCurrent ||
                        movieData.episode_current ||
                        '',
                    )
                  ? 'complete'
                  : 'ongoing',
            },
          });
          console.log(
            '✅ [Repository] Movie created successfully:',
            movieExists.id,
          );
          actualMovieId = movieExists.id;
        } catch (createError: any) {
          console.log('❌ [Repository] Create error:', {
            code: createError.code,
            message: createError.message,
          });

          // If duplicate key, fetch the existing movie
          if (createError.code === 'P2002') {
            console.log(
              'ℹ️ [Repository] Duplicate detected, fetching existing movie...',
            );

            // Try by externalId first (most likely duplicate)
            if (movieData.externalId) {
              console.log(
                '🔍 [Repository] Trying to fetch by externalId:',
                movieData.externalId,
              );
              const existingByExtId = await this.prisma.movie.findFirst({
                where: { externalId: movieData.externalId },
              });
              if (existingByExtId) {
                movieExists = existingByExtId;
                console.log(
                  '✅ [Repository] Found by externalId, using movie id:',
                  movieExists.id,
                );
                actualMovieId = movieExists.id; // Use the existing movie's ID
              }
            }

            // If still not found, try by id
            if (!movieExists) {
              console.log('🔍 [Repository] Trying to fetch by id:', movieId);
              movieExists = await this.prisma.movie.findUnique({
                where: { id: movieId },
              });
              if (movieExists) {
                console.log('✅ [Repository] Found by id');
                actualMovieId = movieExists.id;
              }
            }
          } else {
            throw createError;
          }
        }
      }

      if (!movieExists) {
        console.error(
          '❌ [Repository] Movie still not found after all attempts:',
          {
            movieId,
            hadMovieData: !!movieData,
            externalId: movieData?.externalId,
          },
        );
        throw new Error(`Movie ${movieId} not found and no movieData provided`);
      }

      console.log('✅ [Repository] Using movie id:', actualMovieId);

      // Check if this is the first time the user watches this movie
      const existingHistory = await this.prisma.watchHistory.findUnique({
        where: {
          userId_movieId: {
            userId,
            movieId: actualMovieId,
          },
        },
      });

      let data;
      try {
        data = await this.prisma.watchHistory.upsert({
          where: {
            userId_movieId: {
              userId,
              movieId: actualMovieId,
            },
          },
          update: {
            episodeNumber: episodeNum as any,
            lastWatchedAt: new Date(),
            completed: false,
            serverName: serverName || undefined,
            serverDisplayName: serverDisplayName || undefined,
          },
          create: {
            userId,
            movieId: actualMovieId,
            episodeNumber: episodeNum as any,
            lastWatchedAt: new Date(),
            firstWatchedAt: new Date(),
            completed: false,
            serverName: serverName || null,
            serverDisplayName: serverDisplayName || null,
          },
          include: {
            movie: true,
          },
        });
      } catch (error: any) {
        if (error?.code === 'P2002') {
          console.warn(
            '⚠️ [Repository] Upsert hit unique constraint race condition. Retrying with update.',
          );
          data = await this.prisma.watchHistory.update({
            where: {
              userId_movieId: {
                userId,
                movieId: actualMovieId,
              },
            },
            data: {
              episodeNumber: episodeNum as any,
              lastWatchedAt: new Date(),
              completed: false,
              serverName: serverName || undefined,
              serverDisplayName: serverDisplayName || undefined,
            },
            include: {
              movie: true,
            },
          });
        } else {
          throw error;
        }
      }

      // If it's a new history record, OR a different episode is being watched, increment view in Redis
      const isNewView =
        !existingHistory ||
        existingHistory.episodeNumber !== (episodeNum as any);
      if (isNewView && this.redis) {
        try {
          // Increment total view count buffer
          await this.redis.incr(`movie:views:${actualMovieId}`);

          // Leaderboard logic using ZSET
          const now = dayjs();
          const dailyKey = `leaderboard:daily:${now.format('YYYY-MM-DD')}`;
          const weeklyKey = `leaderboard:weekly:${now.format('YYYY-[W]WW')}`;
          const monthlyKey = `leaderboard:monthly:${now.format('YYYY-MM')}`;

          const pipeline = this.redis.pipeline();

          // Increment scores in ZSETs
          pipeline.zincrby(dailyKey, 1, actualMovieId);
          pipeline.zincrby(weeklyKey, 1, actualMovieId);
          pipeline.zincrby(monthlyKey, 1, actualMovieId);

          // Set expiry so Redis doesn't grow infinitely
          // Daily expires in 7 days (604800s)
          // Weekly expires in 4 weeks (2419200s)
          // Monthly expires in 12 weeks (~3 months, 7257600s)
          pipeline.expire(dailyKey, 604800);
          pipeline.expire(weeklyKey, 2419200);
          pipeline.expire(monthlyKey, 7257600);

          await pipeline.exec();

          console.log(
            `👁️ [Repository] Incremented view for movie ${actualMovieId} and updated leaderboards`,
          );
        } catch (redisError) {
          console.error(
            `❌ [Repository] Failed to increment view in Redis for movie ${actualMovieId}:`,
            redisError,
          );
        }
      }

      return this.toDomain(data);
    } catch (error) {
      console.error('❌ [Repository] addOrUpdate error:', error);
      throw error;
    }
  }

  async getContinueWatching(userId: string, limit = 20): Promise<any[]> {
    const data = await this.prisma.watchHistory.findMany({
      where: {
        userId,
        completed: false,
      },
      select: {
        id: true,
        episodeNumber: true,
        serverName: true,
        serverDisplayName: true,
        lastWatchedAt: true,
        watchedTime: true,
        duration: true,
        movie: {
          select: {
            id: true,
            externalId: true,
            title: true,
            posterUrl: true,
            backdropUrl: true,
            mediaType: true,
            slug: true,
            provider: true,
          },
        },
      },
      orderBy: {
        lastWatchedAt: 'desc',
      },
      take: limit,
    });

    return data;
  }

  async getHistory(userId: string, limit = 20, offset = 0): Promise<any[]> {
    const data = await this.prisma.watchHistory.findMany({
      where: {
        userId,
      },
      include: {
        movie: true,
      },
      orderBy: {
        lastWatchedAt: 'desc',
      },
      take: limit,
      skip: offset,
    });

    // Return raw data with movie included
    return data;
  }

  async remove(
    userId: string,
    movieId: string,
    episodeNumber?: number,
  ): Promise<void> {
    // If no episodeNumber specified, remove ALL episodes for this movie
    if (episodeNumber === undefined) {
      await this.prisma.watchHistory.deleteMany({
        where: {
          userId,
          movieId,
        },
      });
    } else {
      // Remove specific episode only - since we only store one record per movie,
      // we delete by userId_movieId if it matches the episodeNumber
      await this.prisma.watchHistory.deleteMany({
        where: {
          userId,
          movieId,
          episodeNumber,
        },
      });
    }
  }

  private toDomain(data: any): WatchHistory {
    return WatchHistory.create(data.id, {
      userId: data.userId,
      movieId: data.movieId,
      episodeNumber: data.episodeNumber ?? undefined,
      serverName: data.serverName ?? undefined,
      serverDisplayName: data.serverDisplayName ?? undefined,
      firstWatchedAt: data.firstWatchedAt,
      lastWatchedAt: data.lastWatchedAt,
      completed: data.completed,
      watchedTime: data.watchedTime ?? 0,
      duration: data.duration ?? 0,
    });
  }
}
