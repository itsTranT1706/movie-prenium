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
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import {
  CreateWatchlistUseCase,
  UpdateWatchlistUseCase,
  DeleteWatchlistUseCase,
  GetUserWatchlistsUseCase,
  AddMovieToWatchlistUseCase,
  RemoveMovieFromWatchlistUseCase,
  GetWatchlistDetailsUseCase,
  GetWatchlistsContainingMovieUseCase,
} from '../../application';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UserEventType, EVENT_WEIGHTS } from '@/modules/user-event/constants/event-weights';

@Controller('watchlists')
export class WatchlistController {
  constructor(
    private readonly createWatchlistUseCase: CreateWatchlistUseCase,
    private readonly updateWatchlistUseCase: UpdateWatchlistUseCase,
    private readonly deleteWatchlistUseCase: DeleteWatchlistUseCase,
    private readonly getUserWatchlistsUseCase: GetUserWatchlistsUseCase,
    private readonly addMovieToWatchlistUseCase: AddMovieToWatchlistUseCase,
    private readonly removeMovieFromWatchlistUseCase: RemoveMovieFromWatchlistUseCase,
    private readonly getWatchlistDetailsUseCase: GetWatchlistDetailsUseCase,
    private readonly getWatchlistsContainingMovieUseCase: GetWatchlistsContainingMovieUseCase,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  @Get()
  async getUserWatchlists(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 10;

    const result = await this.getUserWatchlistsUseCase.execute({
      userId: req.user.userId,
      page: pageNum,
      limit: limitNum,
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    const { watchlists, totalCount } = result.value;

    return {
      success: true,
      data: {
        watchlists: watchlists.map((w) => ({
          id: w.id,
          name: w.name,
          description: w.description,
          isPublic: w.isPublic,
          coverImage: w.coverImage,
          createdAt: w.createdAt,
          updatedAt: w.updatedAt,
          movieCount: w.movies.length,
          previewMovies: w.movies
            .slice(0, 3)
            .map((m: any) => m.movie?.posterUrl)
            .filter(Boolean),
        })),
        totalCount,
        page: pageNum,
        limit: limitNum,
      },
    };
  }

  @Post()
  async createWatchlist(
    @Req() req: any,
    @Body()
    body: {
      name: string;
      description?: string;
      isPublic?: boolean;
      coverImage?: string;
    },
  ) {
    const result = await this.createWatchlistUseCase.execute({
      userId: req.user.userId,
      name: body.name,
      description: body.description,
      isPublic: body.isPublic,
      coverImage: body.coverImage,
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    const w = result.value;
    return {
      success: true,
      data: {
        id: w.id,
        name: w.name,
        description: w.description,
        isPublic: w.isPublic,
        coverImage: w.coverImage,
        createdAt: w.createdAt,
      },
      message: 'Tạo danh sách xem phim thành công.',
    };
  }

  @Patch(':id')
  async updateWatchlist(
    @Req() req: any,
    @Param('id') id: string,
    @Body()
    body: {
      name?: string;
      description?: string;
      isPublic?: boolean;
      coverImage?: string;
    },
  ) {
    const result = await this.updateWatchlistUseCase.execute({
      id,
      userId: req.user.userId,
      name: body.name,
      description: body.description,
      isPublic: body.isPublic,
      coverImage: body.coverImage,
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    const w = result.value;
    return {
      success: true,
      data: {
        id: w.id,
        name: w.name,
        description: w.description,
        isPublic: w.isPublic,
        coverImage: w.coverImage,
        updatedAt: w.updatedAt,
      },
      message: 'Cập nhật danh sách xem phim thành công.',
    };
  }

  @Delete(':id')
  async deleteWatchlist(@Req() req: any, @Param('id') id: string) {
    const result = await this.deleteWatchlistUseCase.execute({
      id,
      userId: req.user.userId,
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    return {
      success: true,
      message: 'Xóa danh sách xem phim thành công.',
    };
  }

  @Get('containing-movie/:movieId')
  async getWatchlistsContainingMovie(
    @Req() req: any,
    @Param('movieId') movieId: string,
  ) {
    const result = await this.getWatchlistsContainingMovieUseCase.execute({
      userId: req.user.userId,
      movieId,
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    return {
      success: true,
      data: result.value,
    };
  }

  @Get(':id')
  async getWatchlistDetails(
    @Req() req: any,
    @Param('id') id: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 20;

    const result = await this.getWatchlistDetailsUseCase.execute({
      id,
      userId: req.user.userId,
      page: pageNum,
      limit: limitNum,
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    const { watchlist, movies, totalMovies } = result.value;

    return {
      success: true,
      data: {
        watchlist: {
          id: watchlist.id,
          name: watchlist.name,
          description: watchlist.description,
          isPublic: watchlist.isPublic,
          coverImage: watchlist.coverImage,
          userId: watchlist.userId,
          createdAt: watchlist.createdAt,
        },
        movies: movies.map((m) => ({
          id: m.id,
          addedAt: m.addedAt,
          note: m.note,
          movie: m.movie
            ? {
                id: m.movie.id,
                externalId: m.movie.externalId,
                title: m.movie.title,
                mediaType: m.movie.mediaType,
                description: m.movie.description,
                posterUrl: m.movie.posterUrl,
                backdropUrl: m.movie.backdropUrl,
                releaseDate: m.movie.releaseDate,
                duration: m.movie.duration,
                rating: m.movie.rating,
                genres: m.movie.genres,
                slug: m.movie.slug,
              }
            : null,
        })),
        totalMovies,
        page: pageNum,
        limit: limitNum,
      },
    };
  }

  @Get('public/:id')
  async getPublicWatchlist(
    @Param('id') id: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 20;

    const result = await this.getWatchlistDetailsUseCase.execute({
      id,
      page: pageNum,
      limit: limitNum,
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    const { watchlist, movies, totalMovies } = result.value;

    if (!watchlist.isPublic) {
      return { success: false, error: 'Danh sách này ở chế độ riêng tư.' };
    }

    return {
      success: true,
      data: {
        watchlist: {
          id: watchlist.id,
          name: watchlist.name,
          description: watchlist.description,
          isPublic: watchlist.isPublic,
          coverImage: watchlist.coverImage,
          userId: watchlist.userId,
          createdAt: watchlist.createdAt,
        },
        movies: movies.map((m) => ({
          id: m.id,
          addedAt: m.addedAt,
          note: m.note,
          movie: m.movie
            ? {
                id: m.movie.id,
                externalId: m.movie.externalId,
                title: m.movie.title,
                mediaType: m.movie.mediaType,
                description: m.movie.description,
                posterUrl: m.movie.posterUrl,
                backdropUrl: m.movie.backdropUrl,
                releaseDate: m.movie.releaseDate,
                duration: m.movie.duration,
                rating: m.movie.rating,
                genres: m.movie.genres,
                slug: m.movie.slug,
              }
            : null,
        })),
        totalMovies,
        page: pageNum,
        limit: limitNum,
      },
    };
  }

  @Post(':id/movies')
  async addMovie(
    @Req() req: any,
    @Param('id') id: string,
    @Body()
    body: {
      movieId: string;
      externalId?: string;
      movieData?: any;
      note?: string;
    },
  ) {
    const result = await this.addMovieToWatchlistUseCase.execute({
      watchlistId: id,
      userId: req.user.userId,
      movieId: body.movieId,
      externalId: body.externalId,
      movieData: body.movieData,
      note: body.note,
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    this.eventEmitter.emit('user.event.created', {
      userId: req.user.userId,
      movieId: result.value.movieId,
      eventType: UserEventType.WATCHLIST_ADD,
      weight: EVENT_WEIGHTS[UserEventType.WATCHLIST_ADD],
    });

    return {
      success: true,
      message: 'Thêm phim vào danh sách thành công.',
    };
  }

  @Delete(':id/movies/:movieId')
  async removeMovie(
    @Req() req: any,
    @Param('id') id: string,
    @Param('movieId') movieId: string,
  ) {
    const result = await this.removeMovieFromWatchlistUseCase.execute({
      watchlistId: id,
      userId: req.user.userId,
      movieId,
    });

    if (result.isFailure) {
      return { success: false, error: result.error.message };
    }

    this.eventEmitter.emit('user.event.created', {
      userId: req.user.userId,
      movieId: result.value,
      eventType: UserEventType.WATCHLIST_REMOVE,
      weight: EVENT_WEIGHTS[UserEventType.WATCHLIST_REMOVE],
    });

    return {
      success: true,
      message: 'Xóa phim khỏi danh sách thành công.',
    };
  }
}
