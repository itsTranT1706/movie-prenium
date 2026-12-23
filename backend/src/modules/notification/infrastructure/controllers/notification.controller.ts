import {
  Controller,
  Get,
  Patch,
  Delete,
  Param,
  Query,
  Req,
  ParseIntPipe,
  DefaultValuePipe,
  Sse,
  MessageEvent,
  Post,
  Body,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { Request } from 'express';
import { NotificationService } from '../../application/services/notification.service';
import { PushService } from '../../application/services/push.service';
import { TOKEN_SERVICE, TokenPayload, TokenServicePort } from '@/modules/auth/domain';
import { Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';

@Controller('sync')
export class NotificationController {
  constructor(
    private readonly notificationService: NotificationService,
    private readonly pushService: PushService,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: TokenServicePort,
  ) {}

  /** The app sends its FCM token after login and whenever Firebase rotates it. */
  @Post('devices')
  async registerDevice(
    @Req() req: Request & { user: TokenPayload },
    @Body() body: { token?: string; platform?: string },
  ) {
    const token = body?.token?.trim();
    if (!token || token.length > 4096) throw new BadRequestException('token is required');
    const platform = body.platform === 'ios' ? 'ios' : 'android';
    await this.pushService.registerToken(req.user.userId, token, platform);
    return { success: true };
  }

  /** Called on logout so the device stops receiving this user's notifications. */
  @Delete('devices')
  async removeDevice(
    @Req() req: Request & { user: TokenPayload },
    @Body() body: { token?: string },
  ) {
    const token = body?.token?.trim();
    if (!token) throw new BadRequestException('token is required');
    await this.pushService.removeToken(req.user.userId, token);
    return { success: true };
  }

  /** For browsers: EventSource cannot send headers, so it opens `live` with this 60-second ticket in the URL. */
  @Post('ticket')
  createTicket(@Req() req: Request & { user: TokenPayload }) {
    return { success: true, data: { ticket: this.tokenService.generateStreamTicket(req.user) } };
  }

  @Sse('live')
  sse(@Req() req: Request & { user: TokenPayload }): Observable<MessageEvent> {
    const userId = req.user.userId;
    return this.notificationService.getStream().pipe(
      filter(
        (notification) =>
          notification.userId === userId || notification.userId === 'ALL',
      ),
      map(
        (notification) =>
          ({
            data: notification,
          }) as MessageEvent,
      ),
    );
  }

  @Get('test-me')
  async testMe(@Req() req: Request & { user: TokenPayload }) {
    await this.notificationService.create({
      userId: req.user.userId,
      type: 'SYSTEM',
      title: 'Thông báo thử nghiệm 🚀',
      message:
        'Chúc mừng bro! Hệ thống bắn thông báo tự động đã chạy ngon lành.',
      data: { linkUrl: '/profile' },
    });
    return {
      success: true,
      message:
        'Đã bắn 1 thông báo tới tài khoản của bro. Hãy check cái chuông!',
    };
  }

  @Get()
  async findAll(
    @Req() req: Request & { user: TokenPayload },
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    const result = await this.notificationService.findAll(
      req.user.userId,
      page,
      limit,
    );
    return {
      success: true,
      data: result,
    };
  }

  @Get('unread-count')
  async getUnreadCount(@Req() req: Request & { user: TokenPayload }) {
    const count = await this.notificationService.getUnreadCount(
      req.user.userId,
    );
    return {
      success: true,
      data: { count },
    };
  }

  @Patch(':id/read')
  async markAsRead(
    @Param('id') id: string,
    @Req() req: Request & { user: TokenPayload },
  ) {
    await this.notificationService.markAsRead(id, req.user.userId);
    return {
      success: true,
    };
  }

  @Patch('read-all')
  async markAllAsRead(@Req() req: Request & { user: TokenPayload }) {
    await this.notificationService.markAllAsRead(req.user.userId);
    return {
      success: true,
    };
  }

  @Delete()
  async deleteRead(@Req() req: Request & { user: TokenPayload }) {
    await this.notificationService.deleteRead(req.user.userId);
    return {
      success: true,
    };
  }
}
