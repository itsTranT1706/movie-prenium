import { Injectable } from '@nestjs/common';
import { Notification as Row } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import {
  MovieOfNotification,
  Notification,
  NotificationContent,
  NotificationData,
  NotificationRepositoryPort,
} from '../../domain';

const MOVIE = { id: true, title: true, slug: true, externalId: true, posterUrl: true } as const;
const toEntity = (row: Row): Notification => ({ ...row, data: (row.data ?? {}) as NotificationData });

@Injectable()
export class PrismaNotificationRepository implements NotificationRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async create(userIds: string[], content: NotificationContent): Promise<Notification[]> {
    const data = userIds.map((userId) => ({ userId, ...content }));
    return (await this.prisma.notification.createManyAndReturn({ data })).map(toEntity);
  }

  createForEveryone({ type, title, message, data }: NotificationContent): Promise<number> {
    return this.prisma.$executeRaw`
      INSERT INTO public.notifications (id, "userId", type, title, message, data)
      SELECT gen_random_uuid()::text, id, ${type}, ${title}, ${message}, ${JSON.stringify(data)}::jsonb
      FROM public.users`;
  }

  async findByUser(userId: string, page: number, limit: number) {
    const [rows, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);
    return { items: rows.map(toEntity), total };
  }

  countUnread(userId: string): Promise<number> {
    return this.prisma.notification.count({ where: { userId, isRead: false } });
  }

  async markRead(userId: string, id?: string): Promise<void> {
    await this.prisma.notification.updateMany({ where: { userId, id, isRead: false }, data: { isRead: true } });
  }

  async deleteRead(userId: string): Promise<void> {
    await this.prisma.notification.deleteMany({ where: { userId, isRead: true } });
  }

  async deleteUpvoteMilestone(userId: string, commentId: string, milestone: number): Promise<void> {
    await this.prisma.notification.deleteMany({
      where: {
        userId,
        type: 'COMMENT_UPVOTE',
        AND: [
          { data: { path: ['commentId'], equals: commentId } },
          { data: { path: ['milestone'], equals: milestone } },
        ],
      },
    });
  }

  async findUserName(id: string): Promise<string | null> {
    return (await this.prisma.user.findUnique({ where: { id }, select: { name: true } }))?.name ?? null;
  }

  findMovie(name: string): Promise<MovieOfNotification | null> {
    return this.prisma.movie.findFirst({
      where: { OR: [{ id: name }, { slug: name }, { externalId: name }] },
      select: MOVIE,
    });
  }

  async findFollowers(movieId: string): Promise<string[]> {
    const select = { userId: true } as const;
    const [favorites, viewers] = await Promise.all([
      this.prisma.favorite.findMany({ where: { movieId, notifyOnNewEpisode: true }, select }),
      this.prisma.watchHistory.findMany({ where: { movieId, completed: false }, select }),
    ]);
    return [...new Set([...favorites, ...viewers].map((row) => row.userId))];
  }

  async takeWaiting(movieId: string): Promise<string[]> {
    const rows = await this.prisma.favorite.updateManyAndReturn({
      where: { movieId, notifyWhenAvailable: true, availabilityStatus: 'PENDING' },
      data: { availabilityStatus: 'NOTIFIED' },
      select: { userId: true },
    });
    return rows.map((row) => row.userId);
  }
}
