import {
  Controller,
  Get,
  Post,
  Param,
  Req,
  Delete,
  Body,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { PrismaService } from '@/shared/infrastructure/prisma';
import {
  AddFavoriteUseCase,
  GetUserFavoritesUseCase,
  RemoveFavoriteUseCase,
} from '../../application';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UserEventType, EVENT_WEIGHTS } from '@/modules/user-event/constants/event-weights';

@Controller('favorites')
export class FavoriteController {
  constructor(
    private readonly addFavoriteUseCase: AddFavoriteUseCase,
    private readonly getUserFavoritesUseCase: GetUserFavoritesUseCase,
    private readonly removeFavoriteUseCase: RemoveFavoriteUseCase,
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Get()
  async getUserFavorites(@Req() req: any) {
    const result = await this.getUserFavoritesUseCase.execute({
      userId: req.user.userId,
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    // Return favorites with movie details
    return {
      success: true,
      data: result.value.map((f: any) => ({
        id: f.id,
        movieId: f.movieId,
        notifyOnNewEpisode: f.notifyOnNewEpisode,
        notifyWhenAvailable: f.notifyWhenAvailable,
        availabilityStatus: f.availabilityStatus,
        createdAt: f.createdAt,
        movie: f.movie
          ? {
              id: f.movie.id,
              externalId: f.movie.externalId,
              title: f.movie.title,
              originalTitle: f.movie.originalTitle,
              mediaType: f.movie.mediaType,
              description: f.movie.description,
              posterUrl: f.movie.posterUrl,
              backdropUrl: f.movie.backdropUrl,
              trailerUrl: f.movie.trailerUrl,
              releaseDate: f.movie.releaseDate,
              duration: f.movie.duration,
              rating: f.movie.rating,
              genres: f.movie.genres,
              slug: f.movie.slug,
            }
          : null,
      })),
    };
  }

  @Post(':movieId')
  async addFavorite(
    @Req() req: any,
    @Param('movieId') movieId: string,
    @Body() body?: { externalId?: string; movieData?: any },
  ) {
    const result = await this.addFavoriteUseCase.execute({
      userId: req.user.userId,
      movieId, // This can be internal UUID or externalId
      externalId: body?.externalId,
      movieData: body?.movieData,
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    const favorite = result.value;

    this.eventEmitter.emit('user.event.created', {
      userId: req.user.userId,
      movieId: favorite.movieId,
      eventType: UserEventType.FAVORITE_ADD,
      weight: EVENT_WEIGHTS[UserEventType.FAVORITE_ADD],
    });

    return {
      success: true,
      data: {
        id: favorite.id,
        movieId: favorite.movieId,
        createdAt: favorite.createdAt,
      },
      message: 'Movie added to favorites',
    };
  }

  @Patch(':movieId/toggle-notify')
  async toggleNotify(
    @Req() req: any,
    @Param('movieId') movieId: string,
    @Body() body?: { movieData?: any },
  ) {
    const userId = req.user.userId;

    // Resolve movieId which can be internal UUID, externalId, or slug
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        movieId,
      );
    const movie = await this.prisma.movie.findFirst({
      where: {
        OR: [
          ...(isUuid ? [{ id: movieId }] : []),
          { externalId: movieId },
          { slug: movieId },
        ],
      },
    });

    let favorite: any = null;

    if (movie) {
      // Check if favorite exists using the resolved internal movie.id
      favorite = await this.prisma.favorite.findUnique({
        where: {
          userId_movieId: { userId, movieId: movie.id },
        },
      });
    }

    if (!favorite) {
      if (body?.movieData) {
        const addResult = await this.addFavoriteUseCase.execute({
          userId,
          movieId,
          movieData: body.movieData,
        });

        if (addResult.isFailure) {
          return { success: false, error: addResult.error.message };
        }

        const resolvedMovieId = addResult.value.movieId;
        const updated = await this.prisma.favorite.update({
          where: {
            userId_movieId: { userId, movieId: resolvedMovieId },
          },
          data: { notifyOnNewEpisode: true },
        });

        return {
          success: true,
          notifyOnNewEpisode: true,
          message: 'Đã bật nhận thông báo khi có tập mới!',
        };
      } else {
        return {
          success: false,
          error:
            'Phim chưa được thêm vào danh sách và không có thông tin chi tiết.',
        };
      }
    }

    if (favorite.notifyOnNewEpisode) {
      // If it was true, toggle off. But only delete from favorite entirely if notifyWhenAvailable is also false.
      if (!favorite.notifyWhenAvailable) {
        await this.prisma.favorite.delete({
          where: { id: favorite.id },
        });

        return {
          success: true,
          notifyOnNewEpisode: false,
          message: 'Đã tắt nhận thông báo và xóa khỏi danh sách yêu thích.',
        };
      } else {
        await this.prisma.favorite.update({
          where: { id: favorite.id },
          data: { notifyOnNewEpisode: false },
        });

        return {
          success: true,
          notifyOnNewEpisode: false,
          message: 'Đã tắt nhận thông báo khi có tập mới.',
        };
      }
    }

    const updated = await this.prisma.favorite.update({
      where: { id: favorite.id },
      data: { notifyOnNewEpisode: true },
    });

    return {
      success: true,
      notifyOnNewEpisode: updated.notifyOnNewEpisode,
      message: updated.notifyOnNewEpisode
        ? 'Đã bật nhận thông báo khi có tập mới!'
        : 'Đã tắt nhận thông báo khi có tập mới.',
    };
  }

  @Patch(':movieId/toggle-availability-notify')
  async toggleAvailabilityNotify(
    @Req() req: any,
    @Param('movieId') movieId: string,
    @Body() body?: { movieData?: any },
  ) {
    const userId = req.user.userId;

    // Resolve movieId which can be internal UUID, externalId, or slug
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        movieId,
      );
    const movie = await this.prisma.movie.findFirst({
      where: {
        OR: [
          ...(isUuid ? [{ id: movieId }] : []),
          { externalId: movieId },
          { slug: movieId },
        ],
      },
    });

    let favorite: any = null;

    if (movie) {
      favorite = await this.prisma.favorite.findUnique({
        where: {
          userId_movieId: { userId, movieId: movie.id },
        },
      });
    }

    if (!favorite) {
      if (body?.movieData) {
        const addResult = await this.addFavoriteUseCase.execute({
          userId,
          movieId,
          movieData: body.movieData,
          notifyWhenAvailable: true,
        });

        if (addResult.isFailure) {
          return { success: false, error: addResult.error.message };
        }

        return {
          success: true,
          notifyWhenAvailable: true,
          message: 'Đã bật nhận thông báo khi phim ra mắt!',
        };
      } else {
        return {
          success: false,
          error:
            'Phim chưa được thêm vào danh sách và không có thông tin chi tiết.',
        };
      }
    }

    if (favorite.notifyWhenAvailable) {
      // Toggle off. Only delete from favorite entirely if notifyOnNewEpisode is also false.
      if (!favorite.notifyOnNewEpisode) {
        await this.prisma.favorite.delete({
          where: { id: favorite.id },
        });

        return {
          success: true,
          notifyWhenAvailable: false,
          message: 'Đã tắt nhận thông báo và xóa khỏi danh sách yêu thích.',
        };
      } else {
        await this.prisma.favorite.update({
          where: { id: favorite.id },
          data: { notifyWhenAvailable: false },
        });

        return {
          success: true,
          notifyWhenAvailable: false,
          message: 'Đã tắt nhận thông báo khi phim ra mắt.',
        };
      }
    }

    const updated = await this.prisma.favorite.update({
      where: { id: favorite.id },
      data: { notifyWhenAvailable: true, availabilityStatus: 'PENDING' }, // Reset status to PENDING on re-enable
    });

    return {
      success: true,
      notifyWhenAvailable: updated.notifyWhenAvailable,
      message: updated.notifyWhenAvailable
        ? 'Đã bật nhận thông báo khi phim ra mắt!'
        : 'Đã tắt nhận thông báo khi phim ra mắt.',
    };
  }

  @Delete(':movieId')
  async removeFavorite(@Req() req: any, @Param('movieId') movieId: string) {
    const result = await this.removeFavoriteUseCase.execute({
      userId: req.user.userId,
      movieId, // Can be internal UUID or externalId (TMDB ID)
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    const internalMovieId = result.value;

    this.eventEmitter.emit('user.event.created', {
      userId: req.user.userId,
      movieId: internalMovieId,
      eventType: UserEventType.FAVORITE_REMOVE,
      weight: EVENT_WEIGHTS[UserEventType.FAVORITE_REMOVE],
    });

    return {
      success: true,
      message: 'Movie removed from favorites',
    };
  }
}
