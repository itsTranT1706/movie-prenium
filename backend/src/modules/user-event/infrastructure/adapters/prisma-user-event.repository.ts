import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { UserEvent, UserEventRepositoryPort } from '../../domain';

@Injectable()
export class PrismaUserEventRepository implements UserEventRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<UserEvent | null> {
    const raw = await this.prisma.userEvent.findUnique({ where: { id } });
    return raw ? this.toDomain(raw) : null;
  }

  async findAll(): Promise<UserEvent[]> {
    const raws = await this.prisma.userEvent.findMany();
    return raws.map(this.toDomain);
  }

  /** Newest `limit` events inside the window. Recent events carry the most weight, so older ones are dropped first. */
  async findByUserId(userId: string, sinceDays = 90, limit = 1000): Promise<UserEvent[]> {
    const since = new Date();
    since.setDate(since.getDate() - sinceDays);

    const raws = await this.prisma.userEvent.findMany({
      where: { userId, createdAt: { gte: since } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return raws.map(this.toDomain);
  }

  async save(entity: UserEvent): Promise<UserEvent> {
    const raw = await this.prisma.userEvent.create({
      data: {
        id: entity.id,
        userId: entity.userId,
        movieId: entity.movieId,
        eventType: entity.eventType as any,
        weight: entity.weight,
        metadata: entity.metadata ?? undefined,
        createdAt: entity.createdAt,
      },
    });
    return this.toDomain(raw);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.userEvent.delete({ where: { id } });
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.userEvent.count({ where: { id } });
    return count > 0;
  }

  private toDomain(raw: any): UserEvent {
    return new UserEvent(
      raw.id,
      raw.userId,
      raw.movieId,
      raw.eventType,
      raw.weight,
      raw.createdAt,
      raw.metadata as Record<string, any> | null,
    );
  }
}
