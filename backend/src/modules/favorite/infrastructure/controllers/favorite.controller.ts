import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { USER_EVENT_CREATED, UserEventType, userEventPayload } from '@/modules/user-event/domain';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { toMovieSummary } from '@/shared/domain';
import {
  AddFavoriteUseCase,
  FavoriteDto,
  GetUserFavoritesUseCase,
  RemoveFavoriteUseCase,
  ToggleFavoriteAlertUseCase,
} from '../../application';
import type { Alert } from '../../domain';

const WHEN: Record<Alert, string> = { notifyOnNewEpisode: 'khi có tập mới', notifyWhenAvailable: 'khi phim ra mắt' };

@Controller('favorites')
export class FavoriteController {
  constructor(
    private readonly getFavorites: GetUserFavoritesUseCase,
    private readonly addFavorite: AddFavoriteUseCase,
    private readonly removeFavorite: RemoveFavoriteUseCase,
    private readonly toggleAlert: ToggleFavoriteAlertUseCase,
    private readonly events: EventEmitter2,
  ) {}

  @Get()
  async list(@CurrentUser() { userId }: AuthenticatedUser) {
    const favorites = await this.getFavorites.execute(userId);
    return {
      success: true,
      data: favorites.map(({ movie, ...favorite }) => ({
        id: favorite.id,
        movieId: favorite.movieId,
        notifyOnNewEpisode: favorite.notifyOnNewEpisode,
        notifyWhenAvailable: favorite.notifyWhenAvailable,
        availabilityStatus: favorite.availabilityStatus,
        createdAt: favorite.createdAt,
        movie: { ...toMovieSummary(movie), originalTitle: movie.originalTitle, trailerUrl: movie.trailerUrl },
      })),
    };
  }

  @Post(':movieId')
  async add(
    @CurrentUser() { userId }: AuthenticatedUser,
    @Param('movieId') movieId: string,
    @Body() hint: FavoriteDto,
  ) {
    const result = await this.addFavorite.execute(userId, movieId, hint);
    if (result.isFailure) return { success: false, error: result.error.message };
    const { id, movieId: storedId, createdAt } = result.value;
    this.events.emit(USER_EVENT_CREATED, userEventPayload(userId, storedId, UserEventType.FAVORITE_ADD));
    return { success: true, data: { id, movieId: storedId, createdAt }, message: 'Movie added to favorites' };
  }

  @Patch(':movieId/toggle-notify')
  toggleNewEpisode(@CurrentUser() user: AuthenticatedUser, @Param('movieId') id: string, @Body() hint: FavoriteDto) {
    return this.toggle(user, id, 'notifyOnNewEpisode', hint);
  }

  @Patch(':movieId/toggle-availability-notify')
  toggleAvailability(@CurrentUser() user: AuthenticatedUser, @Param('movieId') id: string, @Body() hint: FavoriteDto) {
    return this.toggle(user, id, 'notifyWhenAvailable', hint);
  }

  @Delete(':movieId')
  async remove(@CurrentUser() { userId }: AuthenticatedUser, @Param('movieId') movieId: string) {
    const result = await this.removeFavorite.execute(userId, movieId);
    if (result.isFailure) return { success: false, error: result.error.message };
    this.events.emit(USER_EVENT_CREATED, userEventPayload(userId, result.value, UserEventType.FAVORITE_REMOVE));
    return { success: true, message: 'Movie removed from favorites' };
  }

  private async toggle({ userId }: AuthenticatedUser, movieId: string, alert: Alert, hint: FavoriteDto) {
    const result = await this.toggleAlert.execute(userId, movieId, alert, hint);
    if (result.isFailure) return { success: false, error: result.error.message };
    const { on, removed } = result.value;
    const message = on
      ? `Đã bật nhận thông báo ${WHEN[alert]}!`
      : removed
        ? 'Đã tắt nhận thông báo và xóa khỏi danh sách yêu thích.'
        : `Đã tắt nhận thông báo ${WHEN[alert]}.`;
    return { success: true, [alert]: on, message };
  }
}
