import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { CuratedList, ICuratedListRepository } from '../../domain';

@Injectable()
export class PrismaCuratedListRepository implements ICuratedListRepository {
    constructor(private readonly prisma: PrismaService) { }

    async findAll(activeOnly: boolean = false): Promise<CuratedList[]> {
        const lists = await this.prisma.curatedList.findMany({
            where: activeOnly ? { isActive: true } : {},
            include: {
                _count: {
                    select: { movies: true }
                }
            },
            orderBy: { order: 'asc' },
        });

        return lists.map(l => this.mapToEntity(l));
    }

    async findByKey(key: string): Promise<CuratedList | null> {
        const list = await this.prisma.curatedList.findUnique({
            where: { key },
        });

        if (!list) return null;
        return this.mapToEntity(list);
    }

    async create(data: any): Promise<CuratedList> {
        const list = await this.prisma.curatedList.create({
            data: {
                key: data.key,
                title: data.title,
                layoutType: data.layoutType,
                description: data.description,
                isActive: data.isActive,
                order: data.order,
            },
        });

        return this.mapToEntity(list);
    }

    async update(id: string, data: any): Promise<CuratedList> {
        const list = await this.prisma.curatedList.update({
            where: { id },
            data,
        });

        return this.mapToEntity(list);
    }

    async delete(id: string): Promise<void> {
        await this.prisma.curatedList.delete({
            where: { id },
        });
    }

    async updateOrder(updates: { id: string; order: number }[]): Promise<void> {
        await Promise.all(
            updates.map(u => this.prisma.curatedList.update({
                where: { id: u.id },
                data: { order: u.order },
            }))
        );
    }

    private mapToEntity(prismaList: any): CuratedList {
        return CuratedList.create(prismaList.id, {
            key: prismaList.key,
            title: prismaList.title,
            layoutType: prismaList.layoutType,
            description: prismaList.description,
            isActive: prismaList.isActive,
            order: prismaList.order,
            createdAt: prismaList.createdAt,
            updatedAt: prismaList.updatedAt,
            moviesCount: prismaList._count?.movies || 0,
        });
    }
}
