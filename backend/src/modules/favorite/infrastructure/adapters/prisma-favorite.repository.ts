import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { MOVIE_CARD_SELECT, toMovieCard } from '@/shared/infrastructure/prisma/movie-card.select';
import { VISIBLE_MOVIE } from '@/shared/infrastructure/prisma/visible-movie';
import { Alert, Favorite, FavoriteChanges, FavoriteRepositoryPort, FavoriteWithMovie } from '../../domain';

const isDuplicate = (error: unknown) => (error as { code?: string }).code === 'P2002';

@Injectable()
export class PrismaFavoriteRepository implements FavoriteRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findByUser(userId: string): Promise<FavoriteWithMovie[]> {
    const rows = await this.prisma.favorite.findMany({
      where: { userId, movie: VISIBLE_MOVIE },
      include: { movie: { select: MOVIE_CARD_SELECT } },
    });
    return rows.map(({ movie, ...favorite }) => ({ ...favorite, movie: toMovieCard(movie) }));
  }

  findByUserAndMovie(userId: string, movieId: string): Promise<Favorite | null> {
    return this.prisma.favorite.findUnique({ where: { userId_movieId: { userId, movieId } } });
  }

  async create(userId: string, movieId: string, alert?: Alert): Promise<Favorite | null> {
    try {
      return await this.prisma.favorite.create({ data: { userId, movieId, ...(alert && { [alert]: true }) } });
    } catch (error) {
      if (isDuplicate(error)) return null;
      throw error;
    }
  }

  async update(id: string, data: FavoriteChanges): Promise<void> {
    await this.prisma.favorite.update({ where: { id }, data });
  }

  async delete(userId: string, movieId: string): Promise<boolean> {
    return (await this.prisma.favorite.deleteMany({ where: { userId, movieId } })).count > 0;
  }
}
