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
import { JwtAuthGuard, RolesGuard, TierGuard } from '@/modules/auth/infrastructure/guards';
import { PrismaService } from '@/shared/infrastructure/prisma';
import {
  AddFavoriteUseCase,
  GetUserFavoritesUseCase,
  RemoveFavoriteUseCase,
} from '../../application';

// @UseGuards(TierGuard)
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('favorites')
export class FavoriteController {
  constructor(
    private readonly addFavoriteUseCase: AddFavoriteUseCase,
    private readonly getUserFavoritesUseCase: GetUserFavoritesUseCase,
    private readonly removeFavoriteUseCase: RemoveFavoriteUseCase,
    private readonly prisma: PrismaService,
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
        notifyOnNewEpisode: f.notifyOnNewEpisode, // Include notify state!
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
  async toggleNotify(@Req() req: any, @Param('movieId') movieId: string) {
    const userId = req.user.userId;
    
    // Resolve movieId which can be internal UUID, externalId, or slug
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(movieId);
    const movie = await this.prisma.movie.findFirst({
      where: {
        OR: [
          ...(isUuid ? [{ id: movieId }] : []),
          { externalId: movieId },
          { slug: movieId }
        ]
      }
    });

    if (!movie) {
      return { success: false, error: 'Phim chưa được thêm vào danh sách yêu thích' };
    }

    // First, check if favorite exists using the resolved internal movie.id
    const favorite = await this.prisma.favorite.findUnique({
      where: {
        userId_movieId: { userId, movieId: movie.id }
      }
    });

    if (!favorite) {
      return { success: false, error: 'Phim chưa được thêm vào danh sách yêu thích' };
    }

    const updated = await this.prisma.favorite.update({
      where: { id: favorite.id },
      data: { notifyOnNewEpisode: !favorite.notifyOnNewEpisode }
    });

    return {
      success: true,
      notifyOnNewEpisode: updated.notifyOnNewEpisode,
      message: updated.notifyOnNewEpisode 
        ? 'Đã bật nhận thông báo khi có tập mới!' 
        : 'Đã tắt nhận thông báo khi có tập mới.'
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

    return {
      success: true,
      message: 'Movie removed from favorites',
    };
  }
}
