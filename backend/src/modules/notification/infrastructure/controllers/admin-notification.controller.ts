import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import { Roles } from '@/shared/infrastructure/auth/guards';
import { NotificationService } from '../../application/services/notification.service';

interface SendNotificationDto {
  title: string;
  message: string;
  type: string;
  targetUserId?: string;
  linkUrl?: string;
  iconUrl?: string;
}

@Controller('admin/notifications')
@Roles('ADMIN')
export class AdminNotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async sendNotification(@Body() dto: SendNotificationDto) {
    const result = await this.notificationService.sendAdminNotification(dto);
    return {
      success: true,
      data: result,
      message: 'Thông báo đã được gửi thành công.',
    };
  }
}
