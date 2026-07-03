import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { IActorRepository } from '../../domain/ports';
import { Actor } from '@prisma/client';

@Injectable()
export class PrismaActorRepository implements IActorRepository {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: string, limit: number = 4): Promise<Actor[]> {
    if (!query) return [];
    return this.prisma.actor.findMany({
      where: {
        name: {
          contains: query,
          mode: 'insensitive',
        },
      },
      take: limit,
      orderBy: {
        name: 'asc',
      },
    });
  }

  async count(query: string): Promise<number> {
    if (!query) return 0;
    return this.prisma.actor.count({
      where: {
        name: {
          contains: query,
          mode: 'insensitive',
        },
      },
    });
  }
}
