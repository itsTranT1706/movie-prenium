import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import {
  NewSkipIntro,
  SkipIntro,
  SkipIntroDetails,
  SkipIntroRepositoryPort,
  SkipIntroStatus,
  SkipIntroTimes,
  VoteType,
} from '../../domain';

const MAX_LISTED = 500;

@Injectable()
export class PrismaSkipIntroRepository implements SkipIntroRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string): Promise<SkipIntro | null> {
    return this.prisma.skipIntro.findUnique({ where: { id } });
  }

  findApproved(movieId: string, episodeNumber: number | null): Promise<SkipIntro | null> {
    return this.prisma.skipIntro.findFirst({
      where: { movieId, episodeNumber, status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findDetails(where: { status?: SkipIntroStatus; movieId?: string }): Promise<SkipIntroDetails[]> {
    const rows = await this.prisma.skipIntro.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: MAX_LISTED,
      include: {
        votes: { select: { voteType: true } },
        contributor: { select: { id: true, name: true, email: true } },
      },
    });
    const movies = await this.prisma.movie.findMany({
      where: { id: { in: [...new Set(rows.map((row) => row.movieId))] } },
      select: { id: true, title: true, posterUrl: true },
    });
    const movieOf = new Map(movies.map((movie) => [movie.id, movie]));
    return rows.map(({ votes, updatedAt: _, ...row }) => {
      const upvotes = votes.filter((vote) => vote.voteType === 'UPVOTE').length;
      const movie = movieOf.get(row.movieId);
      return {
        ...row,
        movieTitle: movie?.title ?? null,
        moviePoster: movie?.posterUrl ?? null,
        upvotes,
        downvotes: votes.length - upvotes,
      };
    });
  }

  create(data: NewSkipIntro): Promise<SkipIntro> {
    return this.prisma.skipIntro.create({ data });
  }

  async update(id: string, data: Partial<SkipIntroTimes> & { status?: SkipIntroStatus }): Promise<SkipIntro | null> {
    const [row] = await this.prisma.skipIntro.updateManyAndReturn({ where: { id }, data });
    return row ?? null;
  }

  async replace({ contributorId, ...entry }: NewSkipIntro): Promise<SkipIntro> {
    const { movieId, episodeNumber } = entry;
    const known = await this.prisma.skipIntro.findFirst({ where: { movieId, episodeNumber }, select: { id: true } });
    return known
      ? this.prisma.skipIntro.update({ where: { id: known.id }, data: entry })
      : this.prisma.skipIntro.create({ data: { ...entry, contributorId } });
  }

  async delete(id: string): Promise<boolean> {
    return (await this.prisma.skipIntro.deleteMany({ where: { id } })).count > 0;
  }

  async vote(skipIntroId: string, userId: string, voteType: VoteType): Promise<number | null> {
    const data = { skipIntroId, userId, voteType };
    const { count } = await this.prisma.skipIntroVote.createMany({ data, skipDuplicates: true });
    if (!count) return null;
    await this.prisma.skipIntro.update({ where: { id: skipIntroId }, data: { voteCount: { increment: 1 } } });
    const votes = (type: VoteType) => this.prisma.skipIntroVote.count({ where: { skipIntroId, voteType: type } });
    return (await votes('UPVOTE')) - (await votes('DOWNVOTE'));
  }
}
