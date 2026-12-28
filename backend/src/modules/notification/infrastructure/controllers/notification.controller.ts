import { Body, Controller, Delete, Get, Inject, MessageEvent, Param, Patch, Post, Query, Sse } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { fromEvent, Observable } from 'rxjs';
import { filter, map, mergeMap, takeUntil } from 'rxjs/operators';
import { TOKEN_SERVICE, TokenServicePort } from '@/modules/auth/domain';
import type { AuthenticatedUser } from '@/shared/infrastructure/auth/authenticated-user';
import { CurrentUser } from '@/shared/infrastructure/auth/decorators';
import { SESSION_CHANGED, SessionChanged, SESSIONS, SessionsPort } from '@/shared/ports';
import {
  GetNotificationsUseCase,
  ManageDevicesUseCase,
  ManageNotificationsUseCase,
  NotificationHub,
  NotificationsQuery,
  RegisterDeviceDto,
} from '../../application';

@Controller('sync')
export class NotificationController {
  constructor(
    private readonly hub: NotificationHub,
    private readonly getNotifications: GetNotificationsUseCase,
    private readonly manage: ManageNotificationsUseCase,
    private readonly devices: ManageDevicesUseCase,
    private readonly events: EventEmitter2,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenServicePort,
    @Inject(SESSIONS) private readonly sessions: SessionsPort,
  ) {}

  /** The app sends its FCM token after login and whenever Firebase rotates it. */
  @Post('devices')
  async registerDevice(@CurrentUser() { userId }: AuthenticatedUser, @Body() dto: RegisterDeviceDto) {
    await this.devices.register(userId, dto);
    return { success: true };
  }

  /** Called on logout so the device stops receiving this user's notifications. */
  @Delete('devices')
  async removeDevice(@CurrentUser() { userId }: AuthenticatedUser, @Body() { token }: RegisterDeviceDto) {
    await this.devices.remove(userId, token);
    return { success: true };
  }

  /** For browsers: EventSource cannot send headers, so it opens `live` with this 60-second ticket in the URL. */
  @Post('ticket')
  createTicket(@CurrentUser() user: AuthenticatedUser) {
    return { success: true, data: { ticket: this.tokens.generateStreamTicket(user) } };
  }

  /** Ends with the session: a stream that is open knows nothing of a logout by itself. */
  @Sse('live')
  live(@CurrentUser() { userId, sessionId }: AuthenticatedUser): Observable<MessageEvent> {
    const ended = fromEvent(this.events, SESSION_CHANGED).pipe(
      filter((event) => (event as SessionChanged).userId === userId),
      mergeMap(() => this.sessions.follow(sessionId).catch(() => null)),
      filter((session) => !session),
    );
    return this.hub.streamFor(userId).pipe(
      map((notification) => ({ data: notification })),
      takeUntil(ended),
    );
  }

  @Get()
  async list(@CurrentUser() { userId }: AuthenticatedUser, @Query() { page, limit }: NotificationsQuery) {
    return { success: true, data: await this.getNotifications.execute(userId, page, limit) };
  }

  @Get('unread-count')
  async unreadCount(@CurrentUser() { userId }: AuthenticatedUser) {
    return { success: true, data: { count: await this.getNotifications.countUnread(userId) } };
  }

  @Patch('read-all')
  async markAllRead(@CurrentUser() { userId }: AuthenticatedUser) {
    await this.manage.markRead(userId);
    return { success: true };
  }

  @Patch(':id/read')
  async markRead(@CurrentUser() { userId }: AuthenticatedUser, @Param('id') id: string) {
    await this.manage.markRead(userId, id);
    return { success: true };
  }

  @Delete()
  async deleteRead(@CurrentUser() { userId }: AuthenticatedUser) {
    await this.manage.deleteRead(userId);
    return { success: true };
  }
}
