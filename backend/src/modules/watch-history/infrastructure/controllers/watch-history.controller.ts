import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Query,
  Req,
  Param,
  ParseIntPipe,
  UseGuards,
  Inject,
  BadRequestException,
} from '@nestjs/common';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import {
  AddWatchHistoryUseCase,
  GetContinueWatchingUseCase,
  GetUserHistoryUseCase,
  RemoveWatchHistoryUseCase,
} from '../../application';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { Redis } from '@upstash/redis';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UserEventType, EVENT_WEIGHTS } from '@/modules/user-event/constants/event-weights';
@Controller('watch-history')
export class WatchHistoryController {
  constructor(
    private readonly addWatchHistoryUseCase: AddWatchHistoryUseCase,
    private readonly getContinueWatchingUseCase: GetContinueWatchingUseCase,
    private readonly getUserHistoryUseCase: GetUserHistoryUseCase,
    private readonly removeWatchHistoryUseCase: RemoveWatchHistoryUseCase,
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Post()
  async addWatchHistory(
    @Req() req: any,
    @Body()
    body: {
      movieId: string;
      episodeNumber?: number;
      serverName?: string;
      movieData?: any;
      serverDisplayName?: string;
      serverId?: string;
    },
  ) {
    console.log('🔐 [WatchHistory] Request user:', req.user);
    console.log(
      '📦 [WatchHistory] Raw body received:',
      JSON.stringify(body, null, 2),
    );

    // JWT payload uses 'userId' not 'id'
    const userId = req.user?.userId || req.user?.id;

    if (!userId) {
      console.error('❌ [WatchHistory] No userId found in request');
      throw new Error('User not authenticated');
    }

    console.log('🎬 [WatchHistory] Adding watch history:', {
      userId,
      movieId: body.movieId,
      episodeNumber: body.episodeNumber,
      serverName: body.serverName,
      hasMovieData: !!body.movieData,
      movieDataKeys: body.movieData ? Object.keys(body.movieData) : [],
    });

    try {
      const result = await this.addWatchHistoryUseCase.execute(
        userId,
        body.movieId,
        body.episodeNumber,
        body.serverName,
        body.movieData,
        body.serverDisplayName,
      );
      console.log('✅ [WatchHistory] Successfully added:', result);
      return result;
    } catch (error) {
      console.error('❌ [WatchHistory] Failed to add:', error);
      throw error;
    }
  }

  @Get('continue')
  async getContinueWatching(
    @Req() req: any,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
  ) {
    const userId = req.user?.userId || req.user?.id;
    return await this.getContinueWatchingUseCase.execute(userId, limit);
  }

  @Get()
  async getHistory(
    @Req() req: any,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
    @Query('offset', new ParseIntPipe({ optional: true })) offset?: number,
  ) {
    const userId = req.user?.userId || req.user?.id;
    return await this.getUserHistoryUseCase.execute(userId, limit, offset);
  }

  @Delete()
  async removeWatchHistory(
    @Req() req: any,
    @Body() body: { movieId: string; episodeNumber?: number },
  ) {
    const userId = req.user?.userId || req.user?.id;
    await this.removeWatchHistoryUseCase.execute(
      userId,
      body.movieId,
      body.episodeNumber,
    );
    return { message: 'Watch history removed successfully' };
  }

  @Post('progress')
  async updateProgress(
    @Req() req: any,
    @Body()
    body: {
      movieId: string;
      episodeNumber?: number;
      watchedTime: number;
      duration: number;
      serverName?: string;
      serverDisplayName?: string;
      flush?: boolean;
    },
  ) {
    console.log(
      '📡 [WatchHistory] Received progress update request:',
      body.movieId,
      body.episodeNumber,
    );
    const userId = req.user?.userId || req.user?.id;
    if (!userId) {
      throw new BadRequestException('User not authenticated');
    }

    const {
      movieId,
      episodeNumber,
      watchedTime,
      duration,
      serverName,
      serverDisplayName,
      flush,
    } = body;

    if (!movieId || watchedTime === undefined || duration === undefined) {
      throw new BadRequestException(
        'Missing required fields: movieId, watchedTime, duration',
      );
    }

    // Backend validation limits
    if (duration <= 0 || duration > 18000) {
      throw new BadRequestException(
        'Invalid duration (must be > 0 and <= 5 hours)',
      );
    }
    if (watchedTime < 0 || watchedTime > duration) {
      throw new BadRequestException(
        'Invalid watchedTime (must be between 0 and duration)',
      );
    }

    // Resolve the actual database movie ID (resilient to slug/id mismatches)
    // Check if it's already a valid UUID first
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        movieId,
      );

    let cleanSlug = movieId;
    if (movieId.includes('.tmdb.')) {
      cleanSlug = movieId.split('.tmdb.')[0];
    } else if (movieId.includes('.')) {
      cleanSlug = movieId.split('.')[0];
    }

    const movie = await this.prisma.movie.findFirst({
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

    const resolvedMovieId = movie ? movie.id : movieId;

    // Standardize episode number for Redis key (use 0 for movies/null)
    const epNumForKey =
      episodeNumber !== null && episodeNumber !== undefined ? episodeNumber : 0;
    const progressKey = `user:progress:${userId}:${resolvedMovieId}:${epNumForKey}`;

    const progressData = {
      userId,
      movieId: resolvedMovieId,
      episodeNumber:
        episodeNumber !== null && episodeNumber !== undefined
          ? episodeNumber
          : null,
      watchedTime,
      duration,
      serverName: serverName || null,
      serverDisplayName: serverDisplayName || null,
      lastWatchedAt: new Date().toISOString(),
    };

    let isCompleted = false;
    if (watchedTime >= duration * 0.93) {
      if (movie && movie.mediaType === 'TV') {
        let maxEpNum = 1;
        let isMovieComplete = false;
        if (movie.slug) {
          try {
            const syncState = await this.prisma.movieSyncState.findUnique({
              where: { movieSlug: movie.slug },
            });
            if (syncState && syncState.latestEpisode) {
              const match = syncState.latestEpisode.match(/(\d+)/);
              if (match) maxEpNum = parseInt(match[1], 10);

              // Phim bộ chỉ được coi là hoàn thành nếu đã xem đến tập mới nhất
              // VÀ trạng thái phim là "complete" (hoàn tất)
              isMovieComplete =
                /hoàn\s*tất|hoan\s*tat/i.test(syncState.latestEpisode) ||
                movie.status === 'complete';
            }
          } catch (e) {
            // Ignored
          }
        }
        if (
          episodeNumber !== undefined &&
          episodeNumber >= maxEpNum &&
          isMovieComplete
        ) {
          isCompleted = true;
        }
      } else {
        // Phim lẻ (Movie) chỉ cần xem trên 93% là coi như hoàn thành
        isCompleted = true;
      }
    }

    console.log(
      `⏱️ [WatchHistory] Progress update for ${resolvedMovieId} (Ep: ${epNumForKey}): ${watchedTime}/${duration}`,
    );

    // 1. Save to Upstash Redis with 7-day TTL
    await this.redis.set(progressKey, JSON.stringify(progressData), {
      ex: 60 * 60 * 24 * 7,
    });

    if (flush) {
      // 2. Immediate write to PostgreSQL (flush: true)
      await this.prisma.watchHistory.upsert({
        where: {
          userId_movieId: {
            userId,
            movieId: resolvedMovieId,
          },
        },
        update: {
          episodeNumber:
            episodeNumber !== null && episodeNumber !== undefined
              ? episodeNumber
              : null,
          watchedTime,
          duration,
          lastWatchedAt: new Date(),
          completed: isCompleted,
          serverName: serverName || undefined,
          serverDisplayName: serverDisplayName || undefined,
        },
        create: {
          userId,
          movieId: resolvedMovieId,
          episodeNumber:
            episodeNumber !== null && episodeNumber !== undefined
              ? episodeNumber
              : null,
          watchedTime,
          duration,
          lastWatchedAt: new Date(),
          firstWatchedAt: new Date(),
          completed: isCompleted,
          serverName: serverName || null,
          serverDisplayName: serverDisplayName || null,
        },
      });

      // Remove from dirty set
      await this.redis.srem('user:progress:dirty', progressKey);
    } else {
      // 3. Mark as dirty for cron job to flush later
      await this.redis.sadd('user:progress:dirty', progressKey);
    }

    // Emit event for AI Vector Update
    // Only emit WATCH_PARTIAL if watchedTime > 300s (5 minutes) to avoid noise,
    // or if the movie is very short. But for simplicity, we emit if watchedTime > 120s
    if (isCompleted) {
      this.eventEmitter.emit('user.event.created', {
        userId,
        movieId: resolvedMovieId,
        eventType: UserEventType.WATCH_COMPLETED,
        weight: EVENT_WEIGHTS[UserEventType.WATCH_COMPLETED],
      });
    } else if (watchedTime > 120) {
      this.eventEmitter.emit('user.event.created', {
        userId,
        movieId: resolvedMovieId,
        eventType: UserEventType.WATCH_PARTIAL,
        weight: EVENT_WEIGHTS[UserEventType.WATCH_PARTIAL],
      });
    }

    return { success: true };
  }
}
