import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { ICuratedMovieRepository, CuratedMovie, CreateCuratedMovieData, UpdateCuratedMovieData } from '../../domain';

@Injectable()
export class PrismaCuratedMovieRepository implements ICuratedMovieRepository {
    constructor(private readonly prisma: PrismaService) { }

    async create(data: CreateCuratedMovieData): Promise<CuratedMovie> {
        const movie = await this.prisma.curatedMovie.create({
            data: {
                ...data,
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
                listKey,
                ...(activeOnly && { isActive: true }),
            },
            orderBy: { order: 'asc' },
        });
        return movies.map(this.mapToEntity);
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

    async update(id: string, data: UpdateCuratedMovieData): Promise<CuratedMovie> {
        const movie = await this.prisma.curatedMovie.update({
            where: { id },
            data,
        });
        return this.mapToEntity(movie);
    }

    async delete(id: string): Promise<void> {
        await this.prisma.curatedMovie.delete({
            where: { id },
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
        return {
            ...movie,
            mediaType: movie.mediaType,
            genres: movie.genres,
            backdrops: movie.backdrops,
            posters: movie.posters,
        };
    }
}
