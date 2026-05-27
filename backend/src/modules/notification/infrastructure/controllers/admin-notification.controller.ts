import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { JwtAuthGuard } from '@/modules/auth/infrastructure/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '@/modules/auth/infrastructure/guards/roles.guard';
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
@UseGuards(JwtAuthGuard, RolesGuard)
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
