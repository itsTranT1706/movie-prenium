import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { USER_EVENT_CREATED, UserEventType, userEventPayload } from '@/modules/user-event/domain';
import { Result, toMovieSummary } from '@/shared/domain';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import {
  AddMovieDto,
  AddMovieToWatchlistUseCase,
  CreateWatchlistDto,
  CreateWatchlistUseCase,
  DeleteWatchlistUseCase,
  GetUserWatchlistsUseCase,
  GetWatchlistDetailsUseCase,
  GetWatchlistsContainingMovieUseCase,
  RemoveMovieFromWatchlistUseCase,
  UpdateWatchlistDto,
  UpdateWatchlistUseCase,
  WatchlistMoviesQuery,
  WatchlistsQuery,
} from '../../application';
import type { Watchlist } from '../../domain';

const failed = ({ error }: Result<unknown>) => ({ success: false, error: error.message });

const summary = ({ id, name, description, isPublic, coverImage }: Watchlist) => ({
  id,
  name,
  description,
  isPublic,
  coverImage,
});

@Controller('watchlists')
export class WatchlistController {
  constructor(
    private readonly getWatchlists: GetUserWatchlistsUseCase,
    private readonly getDetails: GetWatchlistDetailsUseCase,
    private readonly getContaining: GetWatchlistsContainingMovieUseCase,
    private readonly createWatchlist: CreateWatchlistUseCase,
    private readonly updateWatchlist: UpdateWatchlistUseCase,
    private readonly deleteWatchlist: DeleteWatchlistUseCase,
    private readonly addToWatchlist: AddMovieToWatchlistUseCase,
    private readonly removeFromWatchlist: RemoveMovieFromWatchlistUseCase,
    private readonly events: EventEmitter2,
  ) {}

  @Get()
  async mine(@CurrentUser() { userId }: AuthenticatedUser, @Query() { page, limit }: WatchlistsQuery) {
    const { lists, total: totalCount } = await this.getWatchlists.execute(userId, page, limit);
    return {
      success: true,
      data: {
        watchlists: lists.map((list) => ({
          ...summary(list),
          createdAt: list.createdAt,
          updatedAt: list.updatedAt,
          movieCount: list.movieCount,
          previewMovies: list.previewPosters,
        })),
        totalCount,
        page,
        limit,
      },
    };
  }

  @Post()
  async create(@CurrentUser() { userId }: AuthenticatedUser, @Body() dto: CreateWatchlistDto) {
    const result = await this.createWatchlist.execute(userId, dto);
    if (result.isFailure) return failed(result);
    return {
      success: true,
      data: { ...summary(result.value), createdAt: result.value.createdAt },
      message: 'Tạo danh sách xem phim thành công.',
    };
  }

  @Patch(':id')
  async update(@CurrentUser() { userId }: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateWatchlistDto) {
    const result = await this.updateWatchlist.execute(userId, id, dto);
    if (result.isFailure) return failed(result);
    return {
      success: true,
      data: { ...summary(result.value), updatedAt: result.value.updatedAt },
      message: 'Cập nhật danh sách xem phim thành công.',
    };
  }

  @Delete(':id')
  async remove(@CurrentUser() { userId }: AuthenticatedUser, @Param('id') id: string) {
    const result = await this.deleteWatchlist.execute(userId, id);
    return result.isFailure ? failed(result) : { success: true, message: 'Xóa danh sách xem phim thành công.' };
  }

  @Get('containing-movie/:movieId')
  async containing(@CurrentUser() { userId }: AuthenticatedUser, @Param('movieId') movieId: string) {
    return { success: true, data: await this.getContaining.execute(userId, movieId) };
  }

  @Get('public/:id')
  async readPublic(@Param('id') id: string, @Query() { page, limit }: WatchlistMoviesQuery) {
    return this.read(id, null, page, limit);
  }

  @Get(':id')
  async readOne(
    @CurrentUser() { userId }: AuthenticatedUser,
    @Param('id') id: string,
    @Query() { page, limit }: WatchlistMoviesQuery,
  ) {
    return this.read(id, userId, page, limit);
  }

  @Post(':id/movies')
  async addMovie(@CurrentUser() { userId }: AuthenticatedUser, @Param('id') id: string, @Body() dto: AddMovieDto) {
    const result = await this.addToWatchlist.execute(userId, id, dto);
    if (result.isFailure) return failed(result);
    this.events.emit(USER_EVENT_CREATED, userEventPayload(userId, result.value, UserEventType.WATCHLIST_ADD));
    return { success: true, message: 'Thêm phim vào danh sách thành công.' };
  }

  @Delete(':id/movies/:movieId')
  async removeMovie(
    @CurrentUser() { userId }: AuthenticatedUser,
    @Param('id') id: string,
    @Param('movieId') movieId: string,
  ) {
    const result = await this.removeFromWatchlist.execute(userId, id, movieId);
    if (result.isFailure) return failed(result);
    this.events.emit(USER_EVENT_CREATED, userEventPayload(userId, result.value, UserEventType.WATCHLIST_REMOVE));
    return { success: true, message: 'Xóa phim khỏi danh sách thành công.' };
  }

  private async read(id: string, userId: string | null, page: number, limit: number) {
    const result = await this.getDetails.execute(id, userId, page, limit);
    if (result.isFailure) return failed(result);
    const { watchlist, entries, total: totalMovies } = result.value;
    return {
      success: true,
      data: {
        watchlist: { ...summary(watchlist), userId: watchlist.userId, createdAt: watchlist.createdAt },
        movies: entries.map(({ id: entryId, addedAt, note, movie }) => ({
          id: entryId,
          addedAt,
          note,
          movie: toMovieSummary(movie),
        })),
        totalMovies,
        page,
        limit,
      },
    };
  }
}
