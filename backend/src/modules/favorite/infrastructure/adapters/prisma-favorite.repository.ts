import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { VISIBLE_MOVIE } from '@/shared/infrastructure/prisma/visible-movie';
import { Favorite, FavoriteRepositoryPort } from '../../domain';
import { MOVIE_CARD_SELECT } from '../../../../shared/infrastructure/prisma/movie-card.select';

@Injectable()
export class PrismaFavoriteRepository implements FavoriteRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<Favorite | null> {
    const fav = await this.prisma.favorite.findUnique({ where: { id } });
    if (!fav) return null;
    return this.toDomain(fav);
  }

  async findAll(): Promise<Favorite[]> {
    const favs = await this.prisma.favorite.findMany();
    return favs.map(this.toDomain);
  }

  async findByUserId(userId: string): Promise<Favorite[]> {
    const favs = await this.prisma.favorite.findMany({
      where: { userId, movie: VISIBLE_MOVIE },
      include: { movie: { select: MOVIE_CARD_SELECT } },
    });
    return favs.map((fav) => {
      const favorite = this.toDomain(fav);
      // Attach movie data to favorite (we'll handle this in controller)
      (favorite as any).movie = fav.movie;
      return favorite;
    });
  }

  async findByUserAndMovie(
    userId: string,
    movieId: string,
  ): Promise<Favorite | null> {
    const fav = await this.prisma.favorite.findUnique({
      where: { userId_movieId: { userId, movieId } },
    });
    if (!fav) return null;
    return this.toDomain(fav);
  }

  async save(entity: Favorite): Promise<Favorite> {
    const fav = await this.prisma.favorite.upsert({
      where: { id: entity.id },
      update: {
        userId: entity.userId,
        movieId: entity.movieId,
        notifyOnNewEpisode: entity.notifyOnNewEpisode,
        notifyWhenAvailable: entity.notifyWhenAvailable,
        availabilityStatus: entity.availabilityStatus,
      },
      create: {
        id: entity.id,
        userId: entity.userId,
        movieId: entity.movieId,
        notifyOnNewEpisode: entity.notifyOnNewEpisode,
        notifyWhenAvailable: entity.notifyWhenAvailable,
        availabilityStatus: entity.availabilityStatus,
      },
    });
    return this.toDomain(fav);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.favorite.delete({ where: { id } });
  }

  async deleteByUserAndMovie(userId: string, movieId: string): Promise<void> {
    await this.prisma.favorite.delete({
      where: { userId_movieId: { userId, movieId } },
    });
  }

  async findPendingAvailabilityByMovieId(movieId: string): Promise<Favorite[]> {
    const favs = await this.prisma.favorite.findMany({
      where: {
        movieId,
        notifyWhenAvailable: true,
        availabilityStatus: 'PENDING',
      },
    });
    return favs.map((fav) => this.toDomain(fav));
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.favorite.count({ where: { id } });
    return count > 0;
  }

  private toDomain(raw: any): Favorite {
    return Favorite.create(raw.id, {
      userId: raw.userId,
      movieId: raw.movieId,
      createdAt: raw.createdAt,
      notifyOnNewEpisode: raw.notifyOnNewEpisode,
      notifyWhenAvailable: raw.notifyWhenAvailable,
      availabilityStatus: raw.availabilityStatus,
    });
  }
}
