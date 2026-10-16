import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service';
import type { CollectionEntity } from '../../domain/entities/collection.entity';
import type { CollectionRepositoryPort } from '../../domain/ports/collection.repository.port';
import { dropTmdbImageFields } from '@/shared/infrastructure/cdn/cdn.util';

@Injectable()
export class PrismaCollectionRepository implements CollectionRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findByTmdbId(tmdbId: string): Promise<CollectionEntity | null> {
    const collection = await this.prisma.collection.findUnique({
      where: { tmdbId },
    });
    return collection;
  }

  async findByName(name: string): Promise<CollectionEntity | null> {
    const collection = await this.prisma.collection.findFirst({
      where: { name },
    });
    return collection;
  }

  async findBySlug(slug: string) {
    const collection = await this.prisma.collection.findUnique({
      where: { slug },
      include: {
        collectionMovies: {
          include: {
            movie: {
              select: {
                id: true,
                title: true,
                originalTitle: true,
                posterUrl: true,
                backdropUrl: true,
                backdrops: true,
                slug: true,
                releaseDate: true,
                quality: true,
                provider: true,
                rating: true,
                lang: true,
                episodeCurrent: true,
                externalId: true,
              },
            },
          },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!collection) return null;

    return {
      ...collection,
      movies: collection.collectionMovies.map((cm) => ({
        ...cm.movie,
        order: cm.order,
      })),
    };
  }

  async findMany(page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.collection.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.collection.count(),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async upsert(
    collection: Partial<CollectionEntity>,
  ): Promise<CollectionEntity> {
    const targetSlug =
      collection.slug || this.generateSlug(collection.name || '');
    // The database stores our own image paths only: a TMDB link is dropped (the column is left untouched).
    const images = dropTmdbImageFields(
      { posterUrl: collection.posterUrl, backdropUrl: collection.backdropUrl },
      ['posterUrl', 'backdropUrl'],
    );

    // 1. Cố gắng upsert bằng tmdbId trước (nếu có)
    if (collection.tmdbId) {
      try {
        return await this.prisma.collection.upsert({
          where: { tmdbId: collection.tmdbId },
          update: {
            // Không nên update lại slug hay name nếu đã tồn tại, chỉ update các thông tin phụ
            ...images,
          },
          create: {
            name: collection.name || '',
            slug: targetSlug,
            tmdbId: collection.tmdbId,
            ...images,
            description: collection.description,
          },
        });
      } catch (error: any) {
        // Lỗi P2002 ở đây thường do: TmdbId chưa tồn tại (nhảy vào create),
        // nhưng slug (tên gốc) thì đã bị Worker khác tạo trước đó với một tmdbId khác (hoặc ko có tmdbId).
        if (error.code === 'P2002') {
          const existingBySlug = await this.prisma.collection.findUnique({
            where: { slug: targetSlug },
          });
          if (existingBySlug) {
            // Collection đã tồn tại theo slug, ta cứ trả về cái này
            return existingBySlug;
          }
        }
        throw error;
      }
    }

    // 2. Nếu không có tmdbId, gộp bằng slug (vì slug là unique)
    try {
      return await this.prisma.collection.upsert({
        where: { slug: targetSlug },
        update: {
          ...images,
        },
        create: {
          name: collection.name || '',
          slug: targetSlug,
          ...images,
          description: collection.description,
        },
      });
    } catch (error: any) {
      // Bắt lỗi Race Condition: Nếu 2 request cùng upsert sinh ra lỗi P2002
      if (error.code === 'P2002') {
        const existing = await this.prisma.collection.findUnique({
          where: { slug: targetSlug },
        });
        if (existing) {
          return existing;
        }
      }
      throw error;
    }
  }

  async addMovieToCollection(
    collectionId: string,
    movieId: string,
    order: number,
  ): Promise<void> {
    await this.prisma.collectionMovie.upsert({
      where: {
        collectionId_movieId: {
          collectionId,
          movieId,
        },
      },
      update: { order },
      create: {
        collectionId,
        movieId,
        order,
      },
    });
  }

  async getCollectionForMovie(movieId: string) {
    const collection = await this.prisma.collection.findFirst({
      where: {
        collectionMovies: {
          some: { movieId },
        },
      },
      include: {
        collectionMovies: {
          select: {
            id: true,
            movieId: true,
            order: true,
            movie: {
              select: {
                id: true,
                title: true,
                originalTitle: true,
                posterUrl: true,
                backdropUrl: true,
                backdrops: true,
                slug: true,
                releaseDate: true,
                quality: true,
                provider: true,
                rating: true,
                lang: true,
                episodeCurrent: true,
                externalId: true,
              },
            },
          },
          orderBy: {
            order: 'asc',
          },
        },
      },
    });

    if (!collection) return null;

    // Transform the data structure
    return {
      ...collection,
      movies: collection.collectionMovies.map((cm) => ({
        ...cm.movie,
        order: cm.order,
      })),
    };
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .trim();
  }
}
