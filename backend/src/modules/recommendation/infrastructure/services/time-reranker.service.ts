import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';

export interface MovieWithDist {
  id: string;
  cosine_dist: number;
}

@Injectable()
export class TimeRerankerService {
  constructor(private readonly prisma: PrismaService) {}

  async rerank(userId: string, movies: MovieWithDist[]): Promise<string[]> {
    if (movies.length === 0) return [];

    const now = new Date();
    const currentHour = now.getHours();

    const rows = await this.prisma.$queryRawUnsafe<
      { genre: string; avg_hour: number; count: bigint }[]
    >(
      `SELECT
        g.genre,
        AVG((e.metadata->>'hourOfDay')::int) as avg_hour,
        COUNT(*) as count
      FROM user_events e
      CROSS JOIN LATERAL unnest(
        (SELECT genres FROM movies WHERE id = e."movieId")
      ) AS g(genre)
      WHERE e."userId" = $1
        AND e."eventType" IN ('WATCH_COMPLETED', 'WATCH_REWATCH', 'SERIES_BINGE')
      GROUP BY g.genre
      HAVING COUNT(*) >= 2`,
      userId,
    );

    if (rows.length === 0) return movies.map((m) => m.id);

    const genreHourMap = new Map(rows.map((r) => [r.genre, r.avg_hour]));

    const movieGenres = await this.prisma.movie.findMany({
      where: { id: { in: movies.map((m) => m.id) } },
      select: { id: true, genres: true },
    });
    const genreLookup = new Map(movieGenres.map((m) => [m.id, m.genres]));

    const scored = movies.map((m) => {
      const genres = genreLookup.get(m.id) || [];
      let boost = 0;
      for (const g of genres) {
        const avgHour = genreHourMap.get(g);
        if (avgHour !== undefined) {
          const rawDiff = Math.abs(currentHour - avgHour);
          const diff = Math.min(rawDiff, 24 - rawDiff);
          boost += Math.max(0, 1 - diff / 12) * 0.15;
        }
      }

      const similarity = 1 - m.cosine_dist / 2;
      const finalScore = similarity * 0.85 + boost;

      return { id: m.id, finalScore };
    });

    scored.sort((a, b) => b.finalScore - a.finalScore);
    return scored.map((s) => s.id);
  }
}
