import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { toFilmInfo } from '@/shared/domain';
import { CastMember, languageNote, MovieCatalogWriterPort, MovieRecord } from '../../domain';
import { RECORD_SELECT, recordToColumns, rowToRecord } from './movie-record.mapper';

@Injectable()
export class PrismaMovieCatalogWriter implements MovieCatalogWriterPort {
  private readonly logger = new Logger(PrismaMovieCatalogWriter.name);

  constructor(private readonly prisma: PrismaService) {}

  async findBySlug(slug: string): Promise<MovieRecord | null> {
    if (!slug.trim()) return null;
    const row = await this.prisma.movie.findFirst({ where: { slug }, select: RECORD_SELECT });
    return row && rowToRecord(row);
  }

  async findHosted({
    slug,
    tmdbId,
    mediaType,
    year,
  }: Pick<MovieRecord, 'slug'> & Partial<MovieRecord>): Promise<string | null> {
    // The seasons of a show share one TMDB id: the year tells them apart.
    const sameTitle =
      tmdbId && year ? [{ externalId: tmdbId, year, mediaType: mediaType === 'tv' ? 'TV' : 'MOVIE' } as const] : [];
    const movie = await this.prisma.movie.findFirst({
      where: { exclusive: { isNot: null }, OR: [{ slug }, ...sameTitle] },
      select: { id: true },
    });
    return movie?.id ?? null;
  }

  async upsert(record: MovieRecord): Promise<{ id: string; created: boolean }> {
    const existing = await this.prisma.movie.findFirst({
      where: { slug: record.slug },
      select: { id: true, exclusive: { select: { id: true } } },
    });
    // The details of a movie we host are the editor's.
    if (existing?.exclusive) return { id: existing.id, created: false };
    // This record comes from KKPhim, so the movie is no longer one that only our CMS has.
    const data = { ...recordToColumns(record), exclusiveOnly: false };

    let id: string;
    if (existing) {
      await this.prisma.movie.update({ where: { id: existing.id }, data });
      id = existing.id;
    } else {
      id = randomUUID();
      await this.prisma.movie.create({ data: { id, ...data } });
    }
    await this.linkActors(id, record.cast);
    return { id, created: !existing };
  }

  async createExclusive(record: MovieRecord): Promise<string> {
    const id = randomUUID();
    await this.prisma.movie.create({ data: { id, ...recordToColumns(record), exclusiveOnly: true } });
    await this.linkActors(id, record.cast);
    return id;
  }

  async updateExclusive(id: string, record: MovieRecord): Promise<boolean> {
    const { castNames, directors, ...columns } = recordToColumns(record);
    const { count } = await this.prisma.movie.updateMany({
      where: { id, exclusiveOnly: true },
      // No names means they could not be looked up this time: keep the ones we have.
      data: { ...columns, ...(castNames.length ? { castNames } : {}), ...(directors.length ? { directors } : {}) },
    });
    if (count) await this.linkActors(id, record.cast);
    return count > 0;
  }

  async updateHostedVideo(id: string, video: { quality?: string; episodeCurrent: string }): Promise<boolean> {
    const movie = await this.prisma.movie.findFirst({
      where: { id, exclusiveOnly: true },
      select: { quality: true, episodeCurrent: true },
    });
    const quality = video.quality ?? movie?.quality;
    if (!movie || (movie.quality === quality && movie.episodeCurrent === video.episodeCurrent)) return false;
    await this.prisma.movie.update({ where: { id }, data: { quality, episodeCurrent: video.episodeCurrent } });
    return true;
  }

  async refreshLanguages(id: string): Promise<boolean> {
    const movie = await this.prisma.movie.findFirst({
      where: { id, exclusiveOnly: true },
      select: { lang: true, subtitles: { select: { language: true } }, exclusive: { select: { info: true } } },
    });
    if (!movie) return false;
    const audio = toFilmInfo(movie.exclusive?.info)?.audio ?? [];
    const lang = languageNote(
      audio,
      movie.subtitles.map((subtitle) => subtitle.language),
    );
    if (lang === movie.lang) return false;
    await this.prisma.movie.update({ where: { id }, data: { lang } });
    return true;
  }

  async findUnsynced(limit: number): Promise<{ id: string; slug: string }[]> {
    const rows = await this.prisma.movie.findMany({
      where: { provider: 'kkphim', slug: { not: null }, syncedAt: null, exclusive: { is: null } },
      orderBy: { modifiedAt: { sort: 'desc', nulls: 'last' } },
      take: limit,
      select: { id: true, slug: true },
    });
    return rows.map((r) => ({ id: r.id, slug: r.slug! }));
  }

  async markSynced(id: string, at: Date = new Date()): Promise<void> {
    await this.prisma.movie.update({ where: { id }, data: { syncedAt: at } });
  }

  async assignSlug(id: string, slug: string): Promise<void> {
    await this.prisma.movie.update({ where: { id }, data: { slug, updatedAt: new Date() } });
  }

  /** Links the Actor profiles of the cast to the movie. Best effort: a failure is logged and never fails the upsert. */
  private async linkActors(movieId: string, cast: CastMember[]): Promise<void> {
    const members = cast.flatMap((m) => (m.actorName?.trim() ? [{ ...m, actorName: m.actorName }] : []));
    if (!members.length) return;
    try {
      const actors = await this.prisma.$transaction(
        members.map((m) =>
          this.prisma.actor.upsert({
            where: { externalId: String(m.id) },
            // a missing photo must not wipe one the actor already has
            update: { name: m.actorName, ...(m.profileUrl ? { profileUrl: m.profileUrl } : {}) },
            create: {
              externalId: String(m.id),
              name: m.actorName,
              profileUrl: m.profileUrl,
              alternativeNames: [],
            },
            select: { id: true },
          }),
        ),
      );
      await this.prisma.movie.update({
        where: { id: movieId },
        data: { actors: { set: actors.map(({ id }) => ({ id })) } },
      });
    } catch (error) {
      this.logger.error(`Linking actors failed for movie ${movieId}: ${(error as Error).message}`);
    }
  }
}
