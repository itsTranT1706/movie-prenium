import { Module } from '@nestjs/common';
import { PrismaModule } from '@/shared/infrastructure/prisma/prisma.module';
import { NotificationService } from '../application/services/notification.service';
import { PushService } from '../application/services/push.service';
import { NotificationController } from './controllers/notification.controller';
import { AdminNotificationController } from './controllers/admin-notification.controller';
import { NotificationListener } from './listeners/notification.listener';

@Module({
  imports: [PrismaModule],
  controllers: [NotificationController, AdminNotificationController],
  providers: [NotificationService, PushService, NotificationListener],
  exports: [NotificationService, PushService],
})
export class NotificationModule {}
