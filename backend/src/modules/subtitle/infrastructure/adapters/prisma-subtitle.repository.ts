import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { NewSubtitle, Subtitle, SubtitleRepositoryPort } from '../../domain';

@Injectable()
export class PrismaSubtitleRepository implements SubtitleRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string): Promise<Subtitle | null> {
    return this.prisma.subtitle.findUnique({ where: { id } });
  }

  findByEpisode(movieId: string, episodeNumber: number | null): Promise<Subtitle[]> {
    const first = episodeNumber === null || episodeNumber === 1;
    return this.prisma.subtitle.findMany({
      where: { movieId, ...(first ? { OR: [{ episodeNumber: null }, { episodeNumber: 1 }] } : { episodeNumber }) },
      orderBy: { language: 'asc' },
    });
  }

  findByMovie(movieId: string): Promise<Subtitle[]> {
    return this.prisma.subtitle.findMany({
      where: { movieId },
      orderBy: [{ episodeNumber: { sort: 'asc', nulls: 'first' } }, { language: 'asc' }],
    });
  }

  async findLanguages(movieId: string): Promise<string[]> {
    const rows = await this.prisma.subtitle.findMany({ where: { movieId }, select: { language: true } });
    return [...new Set(rows.map((row) => row.language.toLowerCase()))];
  }

  create(data: NewSubtitle): Promise<Subtitle> {
    return this.prisma.subtitle.create({ data });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.subtitle.deleteMany({ where: { id } });
  }

  async setBilingual(id: string, isBilingual: boolean): Promise<string | null> {
    return (await this.prisma.movie.update({ where: { id }, data: { isBilingual }, select: { slug: true } })).slug;
  }
}
