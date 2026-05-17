import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';

@Injectable()
export class NotificationService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: {
    userId: string;
    type: string;
    title: string;
    message: string;
    data?: any;
  }) {
    return this.prisma.notification.create({
      data: {
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        data: data.data || {},
      },
    });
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
  }) {
    // If targetUserId is provided, send to a specific user
    if (data.targetUserId && data.targetUserId !== 'ALL') {
      return this.create({
        userId: data.targetUserId,
        type: data.type,
        title: data.title,
        message: data.message,
        data: { linkUrl: data.linkUrl },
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
      data: data.linkUrl ? { linkUrl: data.linkUrl } : {},
      isRead: false,
    }));

    // Use createMany for efficiency
    return this.prisma.notification.createMany({
      data: notificationsData,
    });
  }
}
