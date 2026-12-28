import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { RecommendedMovie, TasteRepositoryPort } from '../../domain';

const CARD = {
  id: true,
  externalId: true,
  slug: true,
  title: true,
  originalTitle: true,
  mediaType: true,
  posterUrl: true,
  backdropUrl: true,
  logoUrl: true,
  rating: true,
  releaseDate: true,
  quality: true,
  lang: true,
  episodeCurrent: true,
  duration: true,
  genres: true,
} satisfies Prisma.MovieSelect;

@Injectable()
export class PrismaTasteRepository implements TasteRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findTaste(userId: string): Promise<number[] | null> {
    const [user] = await this.prisma.$queryRaw<
      { userEmbedding: string | null }[]
    >`SELECT "userEmbedding"::text FROM users WHERE id = ${userId}`;
    return user?.userEmbedding ? (JSON.parse(user.userEmbedding) as number[]) : null;
  }

  findMovies(ids: string[]): Promise<RecommendedMovie[]> {
    return this.prisma.movie.findMany({ where: { id: { in: ids }, exclusiveOnly: false }, select: CARD });
  }
}
