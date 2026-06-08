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
import { JwtAuthGuard, RolesGuard, TierGuard } from '@/modules/auth/infrastructure/guards';
import {
  AddWatchHistoryUseCase,
  MarkCompletedUseCase,
  GetContinueWatchingUseCase,
  GetUserHistoryUseCase,
  RemoveWatchHistoryUseCase,
} from '../../application';
import { UPSTASH_REDIS_CLIENT } from '@/shared/infrastructure/redis/upstash-redis.module';
import { Redis } from '@upstash/redis';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';

// @UseGuards(TierGuard)
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('watch-history')
export class WatchHistoryController {
  constructor(
    private readonly addWatchHistoryUseCase: AddWatchHistoryUseCase,
    private readonly markCompletedUseCase: MarkCompletedUseCase,
    private readonly getContinueWatchingUseCase: GetContinueWatchingUseCase,
    private readonly getUserHistoryUseCase: GetUserHistoryUseCase,
    private readonly removeWatchHistoryUseCase: RemoveWatchHistoryUseCase,
    @Inject(UPSTASH_REDIS_CLIENT)
    private readonly redis: Redis,
    private readonly prisma: PrismaService,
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

  @Patch('complete')
  async markCompleted(
    @Req() req: any,
    @Body() body: { movieId: string; episodeNumber?: number },
  ) {
    const userId = req.user?.userId || req.user?.id;
    return await this.markCompletedUseCase.execute(
      userId,
      body.movieId,
      body.episodeNumber,
    );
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
    console.log('📡 [WatchHistory] Received progress update request:', body.movieId, body.episodeNumber);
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
      throw new BadRequestException('Missing required fields: movieId, watchedTime, duration');
    }

    // Backend validation limits
    if (duration <= 0 || duration > 18000) {
      throw new BadRequestException('Invalid duration (must be > 0 and <= 5 hours)');
    }
    if (watchedTime < 0 || watchedTime > duration) {
      throw new BadRequestException('Invalid watchedTime (must be between 0 and duration)');
    }

    // Resolve the actual database movie ID (resilient to slug/id mismatches)
    // Check if it's already a valid UUID first
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(movieId);
    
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
    const epNumForKey = (episodeNumber !== null && episodeNumber !== undefined) ? episodeNumber : 0;
    const progressKey = `user:progress:${userId}:${resolvedMovieId}:${epNumForKey}`;

    const progressData = {
      userId,
      movieId: resolvedMovieId,
      episodeNumber: (episodeNumber !== null && episodeNumber !== undefined) ? episodeNumber : null,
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
        if (movie.slug) {
          try {
            const syncState = await this.prisma.movieSyncState.findUnique({
              where: { movieSlug: movie.slug },
            });
            if (syncState && syncState.latestEpisode) {
              const match = syncState.latestEpisode.match(/(\d+)/);
              if (match) maxEpNum = parseInt(match[1], 10);
            }
          } catch (e) {
            // Ignored
          }
        }
        if (episodeNumber !== undefined && episodeNumber >= maxEpNum) {
          isCompleted = true;
        }
      } else {
        isCompleted = true;
      }
    }

    console.log(`⏱️ [WatchHistory] Progress update for ${resolvedMovieId} (Ep: ${epNumForKey}): ${watchedTime}/${duration}`);

    // 1. Save to Upstash Redis with 7-day TTL
    await this.redis.set(progressKey, JSON.stringify(progressData), {
      ex: 60 * 60 * 24 * 7,
    });

    if (flush) {
      // 2. Immediate write to PostgreSQL (flush: true)
      const episodeDbValue = episodeNumber !== undefined ? episodeNumber : null;
      await this.prisma.watchHistory.upsert({
        where: {
          userId_movieId_episodeNumber: {
            userId,
            movieId: resolvedMovieId,
            episodeNumber: episodeDbValue as any,
          },
        },
        update: {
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
          episodeNumber: episodeDbValue,
          watchedTime,
          duration,
          lastWatchedAt: new Date(),
          firstWatchedAt: new Date(),
          completed: isCompleted,
          serverName: serverName || null,
          serverDisplayName: serverDisplayName || null,
        },
      });

      if (isCompleted && movie && movie.mediaType === 'TV') {
        await this.prisma.watchHistory.updateMany({
          where: {
            userId,
            movieId: resolvedMovieId,
          },
          data: {
            completed: true,
          },
        });
      }

      // Remove from dirty set
      await this.redis.srem('user:progress:dirty', progressKey);
    } else {
      // 3. Mark as dirty for cron job to flush later
      await this.redis.sadd('user:progress:dirty', progressKey);
    }

    return { success: true };
  }
}
