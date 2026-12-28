import { Body, Controller, Delete, Get, Headers, Post, Query } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { detectPlatform } from '@/modules/analytics/domain';
import { USER_EVENT_CREATED, UserEventType, userEventPayload } from '@/modules/user-event/domain';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import {
  ForgetDto,
  GetContinueWatchingUseCase,
  GetUserHistoryUseCase,
  HistoryQuery,
  ProgressDto,
  RemoveWatchHistoryUseCase,
  ReportProgressUseCase,
  StartWatchingDto,
  StartWatchingUseCase,
} from '../../application';

const TASTE = { started: UserEventType.WATCH_PARTIAL, finished: UserEventType.WATCH_COMPLETED };

@Controller('watch-history')
export class WatchHistoryController {
  constructor(
    private readonly startWatching: StartWatchingUseCase,
    private readonly reportProgress: ReportProgressUseCase,
    private readonly getContinueWatching: GetContinueWatchingUseCase,
    private readonly getHistory: GetUserHistoryUseCase,
    private readonly removeHistory: RemoveWatchHistoryUseCase,
    private readonly events: EventEmitter2,
  ) {}

  @Post()
  start(
    @CurrentUser() { userId }: AuthenticatedUser,
    @Body() dto: StartWatchingDto,
    @Headers('user-agent') userAgent?: string,
  ) {
    return this.startWatching.execute(userId, dto, detectPlatform(userAgent));
  }

  @Post('progress')
  async progress(@CurrentUser() { userId }: AuthenticatedUser, @Body() dto: ProgressDto) {
    const { movieId, reached } = await this.reportProgress.execute(userId, dto);
    if (reached) this.events.emit(USER_EVENT_CREATED, userEventPayload(userId, movieId, TASTE[reached]));
    return { success: true };
  }

  @Get('continue')
  continueWatching(@CurrentUser() { userId }: AuthenticatedUser, @Query() { limit }: HistoryQuery) {
    return this.getContinueWatching.execute(userId, limit);
  }

  @Get()
  list(@CurrentUser() { userId }: AuthenticatedUser, @Query() { limit, offset }: HistoryQuery) {
    return this.getHistory.execute(userId, limit, offset);
  }

  @Delete()
  async forget(@CurrentUser() { userId }: AuthenticatedUser, @Body() dto: ForgetDto) {
    await this.removeHistory.execute(userId, dto);
    return { message: 'Watch history removed successfully' };
  }
}
