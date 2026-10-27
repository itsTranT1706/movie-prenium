import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { Subject, Observable } from 'rxjs';
import * as crypto from 'crypto';
import { PushService } from './push.service';

@Injectable()
export class NotificationService {
  private readonly notification$ = new Subject<any>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushService,
  ) {}

  getStream(): Observable<any> {
    return this.notification$.asObservable();
  }

  /** Every notification goes through here: SSE for open apps, FCM so closed apps get it too. */
  emitLive(notification: any) {
    this.notification$.next(notification);
    this.push.send(notification);
  }

  async create(data: {
    userId: string;
    type: string;
    title: string;
    message: string;
    data?: any;
  }) {
    const notification = await this.prisma.notification.create({
      data: {
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        data: data.data || {},
      },
    });
    this.emitLive(notification);
    return notification;
  }

  async findAll(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);

    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getUnreadCount(userId: string) {
    return this.prisma.notification.count({
      where: {
        userId,
        isRead: false,
      },
    });
  }

  async markAsRead(id: string, userId: string) {
    return this.prisma.notification.update({
      where: { id, userId },
      data: { isRead: true },
    });
  }

  async markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  async deleteRead(userId: string) {
    return this.prisma.notification.deleteMany({
      where: { userId, isRead: true },
    });
  }

  async sendAdminNotification(data: {
    title: string;
    message: string;
    type: string;
    targetUserId?: string;
    linkUrl?: string;
    iconUrl?: string;
  }) {
    // If targetUserId is provided, send to a specific user
    if (data.targetUserId && data.targetUserId !== 'ALL') {
      return this.create({
        userId: data.targetUserId,
        type: data.type,
        title: data.title,
        message: data.message,
        data: {
          linkUrl: data.linkUrl,
          iconUrl: data.iconUrl,
        },
      });
    }

    // Otherwise, send to all users
    const users = await this.prisma.user.findMany({
      select: { id: true },
    });

    const notificationsData = users.map((user) => ({
      userId: user.id,
      type: data.type,
      title: data.title,
      message: data.message,
      data: {
        ...(data.linkUrl ? { linkUrl: data.linkUrl } : {}),
        ...(data.iconUrl ? { iconUrl: data.iconUrl } : {}),
      },
      isRead: false,
    }));

    // Use createMany for efficiency
    const result = await this.prisma.notification.createMany({
      data: notificationsData,
    });

    // Emit a single broadcast notification for the real-time client stream
    const broadcastEvent = {
      id: crypto.randomUUID(),
      userId: 'ALL',
      type: data.type,
      title: data.title,
      message: data.message,
      data: {
        ...(data.linkUrl ? { linkUrl: data.linkUrl } : {}),
        ...(data.iconUrl ? { iconUrl: data.iconUrl } : {}),
      },
      isRead: false,
      createdAt: new Date(),
    };
    this.emitLive(broadcastEvent);

    return result;
  }
}
