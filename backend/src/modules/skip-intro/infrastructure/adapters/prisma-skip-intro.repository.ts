import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { SkipIntro, SkipIntroRepositoryPort } from '../../domain';

@Injectable()
export class PrismaSkipIntroRepository implements SkipIntroRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<SkipIntro | null> {
    const raw = await this.prisma.skipIntro.findUnique({ where: { id } });
    return raw ? this.toDomain(raw) : null;
  }

  async findAll(): Promise<SkipIntro[]> {
    const raws = await this.prisma.skipIntro.findMany();
    return raws.map(this.toDomain);
  }

  async findByMovieAndEpisode(
    movieId: string,
    episodeNumber?: number,
  ): Promise<SkipIntro | null> {
    const raw = await this.prisma.skipIntro.findFirst({
      where: {
        movieId,
        episodeNumber: episodeNumber ?? null,
        status: 'APPROVED',
      },
      orderBy: { createdAt: 'desc' },
    });
    return raw ? this.toDomain(raw) : null;
  }

  async findApprovedByMovieAndEpisode(
    movieId: string,
    episodeNumber?: number,
  ): Promise<SkipIntro | null> {
    const raw = await this.prisma.skipIntro.findFirst({
      where: {
        movieId,
        episodeNumber: episodeNumber ?? null,
        status: 'APPROVED',
      },
      orderBy: { createdAt: 'desc' },
    });
    return raw ? this.toDomain(raw) : null;
  }

  async findPending(): Promise<SkipIntro[]> {
    const raws = await this.prisma.skipIntro.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
    });
    return raws.map(this.toDomain);
  }

  async findAllWithFilters(params: {
    status?: string;
    movieId?: string;
  }): Promise<SkipIntro[]> {
    const where: any = {};
    if (params.status) where.status = params.status;
    if (params.movieId) where.movieId = params.movieId;

    const raws = await this.prisma.skipIntro.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    return raws.map(this.toDomain);
  }

  async save(entity: SkipIntro): Promise<SkipIntro> {
    const raw = await this.prisma.skipIntro.upsert({
      where: { id: entity.id },
      update: {
        introStart: entity.introStart,
        introEnd: entity.introEnd,
        status: entity.status,
        voteCount: entity.voteCount,
      },
      create: {
        id: entity.id,
        movieId: entity.movieId,
        episodeNumber: entity.episodeNumber,
        introStart: entity.introStart,
        introEnd: entity.introEnd,
        status: entity.status,
        contributorId: entity.contributorId,
        voteCount: entity.voteCount,
      },
    });
    return this.toDomain(raw);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.skipIntro.delete({ where: { id } });
  }

  async updateStatus(id: string, status: string): Promise<void> {
    await this.prisma.skipIntro.update({
      where: { id },
      data: { status: status as any },
    });
  }

  async incrementVoteCount(id: string): Promise<void> {
    await this.prisma.skipIntro.update({
      where: { id },
      data: { voteCount: { increment: 1 } },
    });
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.skipIntro.count({ where: { id } });
    return count > 0;
  }

  private toDomain(raw: any): SkipIntro {
    return SkipIntro.create(raw.id, {
      movieId: raw.movieId,
      episodeNumber: raw.episodeNumber,
      introStart: Number(raw.introStart),
      introEnd: Number(raw.introEnd),
      status: raw.status,
      contributorId: raw.contributorId,
      voteCount: raw.voteCount,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    });
  }
}
