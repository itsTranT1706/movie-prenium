import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { NOTIFICATION_REPOSITORY, NotificationRepositoryPort } from '../../domain';
import { SendNotificationDto } from '../dto/notification.dto';
import { NotificationHub } from '../services/notification-hub.service';
import { NotifyUsersUseCase } from './notify-users.use-case';

/** A message an admin wrote, to one user or to everyone. */
@Injectable()
export class SendAdminNotificationUseCase {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY) private readonly notifications: NotificationRepositoryPort,
    private readonly notify: NotifyUsersUseCase,
    private readonly hub: NotificationHub,
  ) {}

  async execute({ targetUserId, linkUrl, iconUrl, ...text }: SendNotificationDto) {
    const content = { ...text, data: { ...(linkUrl && { linkUrl }), ...(iconUrl && { iconUrl }) } };
    if (targetUserId && targetUserId !== 'ALL') return (await this.notify.execute([targetUserId], content))[0];
    const count = await this.notifications.createForEveryone(content);
    this.hub.publishToEveryone({ ...content, id: randomUUID(), isRead: false, createdAt: new Date() });
    return { count };
  }
}
