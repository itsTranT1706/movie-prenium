import { Inject, Injectable } from '@nestjs/common';
import { NOTIFICATION_REPOSITORY, NotificationRepositoryPort } from '../../domain';

/** What a user does with their own notifications. */
@Injectable()
export class ManageNotificationsUseCase {
  constructor(@Inject(NOTIFICATION_REPOSITORY) private readonly notifications: NotificationRepositoryPort) {}

  /** All of them without an id. */
  markRead(userId: string, id?: string): Promise<void> {
    return this.notifications.markRead(userId, id);
  }

  deleteRead(userId: string): Promise<void> {
    return this.notifications.deleteRead(userId);
  }
}
