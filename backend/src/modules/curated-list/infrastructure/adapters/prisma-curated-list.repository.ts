import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { CuratedList, CuratedListChanges, CuratedListRepositoryPort, NewCuratedList } from '../../domain';

const COUNTED = { _count: { select: { movies: true } } } satisfies Prisma.CuratedListInclude;
type Row = Prisma.CuratedListGetPayload<{ include: typeof COUNTED }>;

const toEntity = ({ _count, ...list }: Row): CuratedList => ({ ...list, moviesCount: _count.movies });

@Injectable()
export class PrismaCuratedListRepository implements CuratedListRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findAll({ activeOnly }: { activeOnly: boolean }): Promise<CuratedList[]> {
    const rows = await this.prisma.curatedList.findMany({
      where: activeOnly ? { isActive: true } : {},
      include: COUNTED,
      orderBy: { order: 'asc' },
    });
    return rows.map(toEntity);
  }

  async existsByKey(key: string): Promise<boolean> {
    return (await this.prisma.curatedList.count({ where: { key } })) > 0;
  }

  async create(data: NewCuratedList): Promise<CuratedList> {
    return toEntity(await this.prisma.curatedList.create({ data, include: COUNTED }));
  }

  async update(id: string, data: CuratedListChanges): Promise<CuratedList | null> {
    const [row] = await this.prisma.curatedList.updateManyAndReturn({ where: { id }, data, select: { id: true } });
    return row ? toEntity(await this.prisma.curatedList.findUniqueOrThrow({ where: { id }, include: COUNTED })) : null;
  }

  async delete(id: string): Promise<boolean> {
    return (await this.prisma.curatedList.deleteMany({ where: { id } })).count > 0;
  }

  async updateOrder(updates: { id: string; order: number }[]): Promise<void> {
    await this.prisma.$transaction(
      updates.map(({ id, order }) => this.prisma.curatedList.updateMany({ where: { id }, data: { order } })),
    );
  }
}
