import { Inject, Injectable } from '@nestjs/common';
import { NOTIFICATION_REPOSITORY, NotificationRepositoryPort } from '../../domain';

@Injectable()
export class GetNotificationsUseCase {
  constructor(@Inject(NOTIFICATION_REPOSITORY) private readonly notifications: NotificationRepositoryPort) {}

  async execute(userId: string, page: number, limit: number) {
    const { items, total } = await this.notifications.findByUser(userId, page, limit);
    return { items, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  countUnread(userId: string): Promise<number> {
    return this.notifications.countUnread(userId);
  }
}
