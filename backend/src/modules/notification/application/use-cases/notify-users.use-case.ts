import { Inject, Injectable } from '@nestjs/common';
import { Notification, NOTIFICATION_REPOSITORY, NotificationContent, NotificationRepositoryPort } from '../../domain';
import { NotificationHub } from '../services/notification-hub.service';

/** Stores a notification for each of some users and hands it on. */
@Injectable()
export class NotifyUsersUseCase {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY) private readonly notifications: NotificationRepositoryPort,
    private readonly hub: NotificationHub,
  ) {}

  async execute(userIds: string[], content: NotificationContent): Promise<Notification[]> {
    if (!userIds.length) return [];
    const stored = await this.notifications.create(userIds, content);
    this.hub.publish(stored);
    return stored;
  }
}
