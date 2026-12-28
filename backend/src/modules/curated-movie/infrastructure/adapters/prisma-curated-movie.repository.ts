import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { MOVIE_CARD_SELECT, toMovieCard } from '@/shared/infrastructure/prisma/movie-card.select';
import { POINTS_AT_VISIBLE_MOVIE } from '@/shared/infrastructure/prisma/visible-movie';
import {
  CuratedMovie,
  CuratedMovieChanges,
  CuratedMoviePage,
  CuratedMovieRepositoryPort,
  MovieChanges,
  NewCuratedMovie,
} from '../../domain';

const WITH_MOVIE = {
  movie: { select: { ...MOVIE_CARD_SELECT, backdrops: true, posters: true } },
} satisfies Prisma.CuratedMovieInclude;
type Row = Prisma.CuratedMovieGetPayload<{ include: typeof WITH_MOVIE }>;

const toEntity = ({ movie, ...entry }: Row): CuratedMovie => ({
  ...entry,
  movie: movie ? toMovieCard(movie) : undefined,
});

@Injectable()
export class PrismaCuratedMovieRepository implements CuratedMovieRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<CuratedMovie | null> {
    const row = await this.prisma.curatedMovie.findUnique({ where: { id }, include: WITH_MOVIE });
    return row && toEntity(row);
  }

  async findByListKey(
    listKey: string,
    { activeOnly, page = 1, limit }: { activeOnly: boolean; page?: number; limit?: number },
  ): Promise<CuratedMoviePage> {
    const where: Prisma.CuratedMovieWhereInput = {
      listKey: { equals: listKey, mode: 'insensitive' },
      ...(activeOnly && { isActive: true, ...POINTS_AT_VISIBLE_MOVIE }),
    };
    const [rows, total] = await Promise.all([
      this.prisma.curatedMovie.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: WITH_MOVIE,
        ...(limit && { take: limit, skip: (page - 1) * limit }),
      }),
      this.prisma.curatedMovie.count({ where }),
    ]);
    return { items: rows.map(toEntity), total };
  }

  async findCountryListKey(): Promise<string | null> {
    const list = await this.prisma.curatedList.findFirst({
      where: { layoutType: 'COUNTRY_ROW', isActive: true },
      select: { key: true },
    });
    return list?.key ?? null;
  }

  async isInList(
    listKey: string,
    { externalId, movieId }: { externalId?: string; movieId?: string },
  ): Promise<boolean> {
    const known = [...(externalId ? [{ externalId }] : []), ...(movieId ? [{ movieId }] : [])];
    return known.length > 0 && (await this.prisma.curatedMovie.count({ where: { listKey, OR: known } })) > 0;
  }

  async nextOrder(listKey: string): Promise<number> {
    const { _max } = await this.prisma.curatedMovie.aggregate({ where: { listKey }, _max: { order: true } });
    return (_max.order ?? -1) + 1;
  }

  async create(data: NewCuratedMovie): Promise<CuratedMovie> {
    return toEntity(await this.prisma.curatedMovie.create({ data, include: WITH_MOVIE }));
  }

  async update(id: string, data: CuratedMovieChanges): Promise<CuratedMovie> {
    return toEntity(await this.prisma.curatedMovie.update({ where: { id }, data, include: WITH_MOVIE }));
  }

  async updateMovie(id: string, data: MovieChanges): Promise<void> {
    await this.prisma.movie.update({ where: { id }, data, select: { id: true } });
  }

  async deleteMany(ids: string[]): Promise<number> {
    return (await this.prisma.curatedMovie.deleteMany({ where: { id: { in: ids } } })).count;
  }

  async updateOrders(updates: { id: string; order: number }[]): Promise<void> {
    await this.prisma.$transaction(
      updates.map(({ id, order }) => this.prisma.curatedMovie.updateMany({ where: { id }, data: { order } })),
    );
  }
}
