import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import {
  ActorMovieMatcherPort,
  MovieTitleCandidate,
} from '../../domain/ports/actor-movie-matcher.port';

@Injectable()
export class PrismaActorMovieMatcher implements ActorMovieMatcherPort {
  constructor(private readonly prisma: PrismaService) {}

  async findIdsByTmdbIds(tmdbIds: string[]): Promise<{ id: string }[]> {
    if (tmdbIds.length === 0) return [];
    return this.prisma.movie.findMany({
      where: { externalId: { in: tmdbIds }, provider: 'kkphim' },
      select: { id: true },
    });
  }

  async findByOriginalTitles(titles: string[]): Promise<MovieTitleCandidate[]> {
    if (titles.length === 0) return [];
    return this.prisma.movie.findMany({
      where: { originalTitle: { in: titles, mode: 'insensitive' }, exclusiveOnly: false },
      select: { id: true, originalTitle: true, releaseDate: true },
    });
  }
}
