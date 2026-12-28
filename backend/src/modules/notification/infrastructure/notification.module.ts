import { Module } from '@nestjs/common';
import { AuthModule } from '@/modules/auth/infrastructure/auth.module';
import {
  GetNotificationsUseCase,
  ManageDevicesUseCase,
  ManageNotificationsUseCase,
  NotificationHub,
  NotifyAboutCommentUseCase,
  NotifyAboutMovieUseCase,
  NotifyUsersUseCase,
  SendAdminNotificationUseCase,
} from '../application';
import { DEVICE_TOKEN_REPOSITORY, NOTIFICATION_REPOSITORY, PUSH_SENDER } from '../domain';
import { FirebasePushSender } from './adapters/firebase-push-sender';
import { PrismaDeviceTokenRepository } from './adapters/prisma-device-token.repository';
import { PrismaNotificationRepository } from './adapters/prisma-notification.repository';
import { AdminNotificationController } from './controllers/admin-notification.controller';
import { NotificationController } from './controllers/notification.controller';
import { NotificationListener } from './listeners/notification.listener';

@Module({
  imports: [AuthModule],
  controllers: [NotificationController, AdminNotificationController],
  providers: [
    NotifyUsersUseCase,
    NotifyAboutCommentUseCase,
    NotifyAboutMovieUseCase,
    SendAdminNotificationUseCase,
    GetNotificationsUseCase,
    ManageNotificationsUseCase,
    ManageDevicesUseCase,
    NotificationHub,
    NotificationListener,
    { provide: NOTIFICATION_REPOSITORY, useClass: PrismaNotificationRepository },
    { provide: DEVICE_TOKEN_REPOSITORY, useClass: PrismaDeviceTokenRepository },
    { provide: PUSH_SENDER, useClass: FirebasePushSender },
  ],
})
export class NotificationModule {}
