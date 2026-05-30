import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { ICuratedMovieRepository, CuratedMovie, CreateCuratedMovieData, UpdateCuratedMovieData } from '../../domain';

@Injectable()
export class PrismaCuratedMovieRepository implements ICuratedMovieRepository {
    constructor(private readonly prisma: PrismaService) { }

    private formatData(data: any) {
        const formatted = { ...data };
        
        // If releaseDate is a string (year only), convert to Date for Prisma
        if (typeof data.releaseDate === 'string' && data.releaseDate) {
            const year = parseInt(data.releaseDate, 10);
            if (!isNaN(year)) {
                formatted.releaseDate = new Date(year, 0, 1);
            }
        } else if (data.releaseDate === null) {
            formatted.releaseDate = null;
        }

        return formatted;
    }

    async create(data: CreateCuratedMovieData): Promise<CuratedMovie> {
        const movie = await this.prisma.curatedMovie.create({
            data: {
                ...this.formatData(data),
                genres: data.genres || [],
                backdrops: data.backdrops || [],
                posters: data.posters || [],
            },
        });
        return this.mapToEntity(movie);
    }

    async findById(id: string): Promise<CuratedMovie | null> {
        const movie = await this.prisma.curatedMovie.findUnique({
            where: { id },
        });
        return movie ? this.mapToEntity(movie) : null;
    }

    async findByListKey(listKey: string, activeOnly?: boolean): Promise<CuratedMovie[]> {
        const movies = await this.prisma.curatedMovie.findMany({
            where: {
                listKey: {
                    equals: listKey.trim(),
                    mode: 'insensitive'
                },
                ...(activeOnly && { isActive: true }),
            },
            orderBy: { createdAt: 'desc' },
        });
        return movies.map(this.mapToEntity);
    }

    async findPaginatedByListKey(listKey: string, activeOnly?: boolean, page: number = 1, limit?: number): Promise<{ items: CuratedMovie[], total: number }> {
        const where = {
            listKey: {
                equals: listKey.trim(),
                mode: 'insensitive' as const
            },
            ...(activeOnly && { isActive: true }),
        };

        const args: any = {
            where,
            orderBy: { createdAt: 'desc' },
        };

        if (limit) {
            args.take = limit;
            args.skip = (page - 1) * limit;
        }

        const [movies, total] = await this.prisma.$transaction([
            this.prisma.curatedMovie.findMany(args),
            this.prisma.curatedMovie.count({ where })
        ]);

        return {
            items: movies.map((m: any) => this.mapToEntity(m)),
            total
        };
    }

    async findByExternalId(listKey: string, externalId: string): Promise<CuratedMovie | null> {
        const movie = await this.prisma.curatedMovie.findUnique({
            where: {
                listKey_externalId: {
                    listKey,
                    externalId,
                },
            },
        });
        return movie ? this.mapToEntity(movie) : null;
    }

    async findBySlug(slug: string): Promise<CuratedMovie | null> {
        const movie = await this.prisma.curatedMovie.findFirst({
            where: { slug },
            orderBy: { updatedAt: 'desc' },
        });
        return movie ? this.mapToEntity(movie) : null;
    }

    async update(id: string, data: UpdateCuratedMovieData): Promise<CuratedMovie> {
        const movie = await this.prisma.curatedMovie.update({
            where: { id },
            data: this.formatData(data),
        });
        return this.mapToEntity(movie);
    }

    async delete(id: string): Promise<void> {
        await this.prisma.curatedMovie.delete({
            where: { id },
        });
    }

    async deleteMany(ids: string[]): Promise<void> {
        await this.prisma.curatedMovie.deleteMany({
            where: {
                id: { in: ids },
            },
        });
    }

    async updateOrders(updates: { id: string; order: number }[]): Promise<void> {
        await this.prisma.$transaction(
            updates.map((update) =>
                this.prisma.curatedMovie.update({
                    where: { id: update.id },
                    data: { order: update.order },
                }),
            ),
        );
    }

    private mapToEntity(movie: any): CuratedMovie {
        // Convert Date to string (Year only) for Domain Entity
        const releaseDate = movie.releaseDate instanceof Date 
            ? movie.releaseDate.getFullYear().toString() 
            : movie.releaseDate;

        return {
            id: movie.id,
            externalId: movie.externalId,
            slug: movie.slug,
            title: movie.title,
            originalTitle: movie.originalTitle,
            mediaType: movie.mediaType,
            description: movie.description,
            posterUrl: movie.posterUrl,
            backdropUrl: movie.backdropUrl,
            logoUrl: movie.logoUrl,
            trailerUrl: movie.trailerUrl,
            releaseDate,
            duration: movie.duration,
            rating: movie.rating,
            genres: movie.genres,
            episodeCurrent: movie.episodeCurrent,
            quality: movie.quality,
            lang: movie.lang,
            backdrops: movie.backdrops,
            posters: movie.posters,
            order: movie.order,
            listKey: movie.listKey,
            isActive: movie.isActive,
            createdAt: movie.createdAt,
            updatedAt: movie.updatedAt,
            ageRating: movie.ageRating,
            category: movie.category,
        };
    }
}
