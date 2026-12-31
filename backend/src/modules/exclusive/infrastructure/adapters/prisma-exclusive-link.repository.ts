import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AppError, FilmInfo, toFilmInfo } from '@/shared/domain';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { ExclusiveLink, ExclusiveLinkRepositoryPort, MovieRef } from '../../domain';

const MOVIE_REF = {
  id: true,
  slug: true,
  title: true,
  originalTitle: true,
  posterUrl: true,
  year: true,
  externalId: true,
  exclusiveOnly: true,
} satisfies Prisma.MovieSelect;

const LINK = {
  id: true,
  cmsMovieId: true,
  movieId: true,
  isActive: true,
  linkedBy: true,
  createdAt: true,
  movie: { select: MOVIE_REF },
} satisfies Prisma.ExclusiveMovieSelect;

@Injectable()
export class PrismaExclusiveLinkRepository implements ExclusiveLinkRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  findByCmsMovies(ids: string[]): Promise<ExclusiveLink[]> {
    return this.prisma.exclusiveMovie.findMany({ where: { cmsMovieId: { in: ids } }, select: LINK });
  }

  findById(id: string): Promise<ExclusiveLink | null> {
    return this.prisma.exclusiveMovie.findUnique({ where: { id }, select: LINK });
  }

  findActiveBySlug(slug: string): Promise<{ movieId: string; cmsMovieId: string } | null> {
    return this.prisma.exclusiveMovie.findFirst({
      where: { isActive: true, movie: { slug } },
      select: { movieId: true, cmsMovieId: true },
    });
  }

  async findActive(): Promise<{ id: string; cmsMovieId: string; movieId: string; info: FilmInfo | null }[]> {
    const links = await this.prisma.exclusiveMovie.findMany({
      where: { isActive: true },
      select: { id: true, cmsMovieId: true, movieId: true, info: true },
    });
    return links.map((link) => ({ ...link, info: toFilmInfo(link.info) }));
  }

  create({
    info,
    ...link
  }: {
    cmsMovieId: string;
    movieId: string;
    linkedBy?: string;
    info: FilmInfo | null;
  }): Promise<ExclusiveLink> {
    return explained(this.prisma.exclusiveMovie.create({ data: { ...link, info: stored(info) }, select: LINK }));
  }

  async saveInfo(id: string, info: FilmInfo | null): Promise<void> {
    await explained(
      this.prisma.exclusiveMovie.update({ where: { id }, data: { info: stored(info) }, select: { id: true } }),
    );
  }

  update(id: string, data: { isActive?: boolean; movieId?: string }): Promise<ExclusiveLink> {
    return explained(this.prisma.exclusiveMovie.update({ where: { id }, data, select: LINK }));
  }

  async delete(id: string): Promise<void> {
    await explained(this.prisma.exclusiveMovie.delete({ where: { id }, select: { id: true } }));
  }

  findCatalogMovies(slugs: string[]): Promise<MovieRef[]> {
    return this.prisma.movie.findMany({ where: { slug: { in: slugs } }, select: MOVIE_REF });
  }

  findSameMovies(slug: string, tmdbId: string | null): Promise<MovieRef[]> {
    return this.prisma.movie.findMany({
      where: { slug: { not: null }, OR: [{ slug }, ...(tmdbId ? [{ externalId: tmdbId }] : [])] },
      select: MOVIE_REF,
      take: 10,
    });
  }

  async isInCatalog(id: string): Promise<boolean> {
    return (await this.prisma.movie.count({ where: { id, slug: { not: null } } })) > 0;
  }
}

const stored = (info: FilmInfo | null) => (info ? { ...info } : Prisma.DbNull);

async function explained<T>(write: Promise<T>): Promise<T> {
  try {
    return await write;
  } catch (error) {
    const { code } = error as { code?: string };
    if (code === 'P2002') throw new AppError(409, 'ALREADY_LINKED', 'Phim đã được liên kết');
    if (code === 'P2025') throw new AppError(404, 'LINK_NOT_FOUND', 'Không tìm thấy liên kết');
    throw error;
  }
}
