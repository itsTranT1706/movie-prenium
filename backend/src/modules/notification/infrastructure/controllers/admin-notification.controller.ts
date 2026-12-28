import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Roles } from '@/shared/infrastructure/auth/guards';
import { SendAdminNotificationUseCase, SendNotificationDto } from '../../application';

@Controller('admin/notifications')
@Roles('ADMIN')
export class AdminNotificationController {
  constructor(private readonly send: SendAdminNotificationUseCase) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async create(@Body() dto: SendNotificationDto) {
    return { success: true, data: await this.send.execute(dto), message: 'Thông báo đã được gửi thành công.' };
  }
}
