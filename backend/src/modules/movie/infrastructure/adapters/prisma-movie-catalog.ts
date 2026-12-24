import { Injectable, Logger } from '@nestjs/common';
import { MediaType, Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { EXCLUSIVE_SELECT, VISIBLE_MOVIE } from '@/shared/infrastructure/prisma/visible-movie';
import {
  CastMember,
  CatalogPage,
  CatalogQuery,
  Movie,
  MovieCatalogReaderPort,
  MovieCatalogWriterPort,
  MovieRecord,
  Taxon,
} from '../../domain';
import { MOVIE_CARD_COLUMNS, MOVIE_READ_COLUMNS, rowToMovie } from './movie-row.mapper';

/** List types of the site (`/danh-sach/{type}` on KKPhim) as a condition on the stored columns. */
const TYPE_CONDITIONS: Record<string, Prisma.Sql> = {
  'phim-bo': Prisma.sql`"kkType" = 'series'`,
  'phim-le': Prisma.sql`"kkType" = 'single'`,
  'hoat-hinh': Prisma.sql`"kkType" = 'hoathinh'`,
  'tv-shows': Prisma.sql`"kkType" = 'tvshows'`,
  'phim-vietsub': Prisma.sql`public.f_unaccent(lang) ILIKE '%vietsub%'`,
  'phim-thuyet-minh': Prisma.sql`public.f_unaccent(lang) ILIKE '%thuyet minh%'`,
  'phim-long-tieng': Prisma.sql`public.f_unaccent(lang) ILIKE '%long tieng%'`,
};

const LANGUAGE_CONDITIONS: Record<string, Prisma.Sql> = {
  vietsub: Prisma.sql`public.f_unaccent(lang) ILIKE '%vietsub%'`,
  'thuyet-minh': Prisma.sql`public.f_unaccent(lang) ILIKE '%thuyet minh%'`,
  'long-tieng': Prisma.sql`public.f_unaccent(lang) ILIKE '%long tieng%'`,
};

const HOSTED = Prisma.sql`EXISTS (SELECT 1 FROM public.exclusive_movies x WHERE x."movieId" = movies.id AND x."isActive")`;
/** Ordinary lists: a movie only our CMS has is left out. */
const BROWSABLE = Prisma.sql`NOT "exclusiveOnly"`;
/** Search and lookups: such a movie counts while its link is active. */
const VISIBLE = Prisma.sql`(NOT "exclusiveOnly" OR ${HOSTED})`;

const COLUMNS = Prisma.sql`${Prisma.raw(MOVIE_CARD_COLUMNS.map((c) => `"${c}"`).join(', '))}, ${HOSTED} AS "isExclusive"`;

/** Prisma `select` for the columns of a list; the embedding vectors of the table are never loaded. */
const selectOf = (cols: readonly string[]) => Object.fromEntries(cols.map((c) => [c, true]));
const DETAIL_SELECT = { ...selectOf(MOVIE_READ_COLUMNS), ...EXCLUSIVE_SELECT };
/** Everything rowToRecord reads. */
const RECORD_SELECT = selectOf([
  'id', 'slug', 'externalId', 'imdbId', 'title', 'originalTitle', 'mediaType', 'kkType', 'description', 'year', 'releaseDate',
  'duration', 'rating', 'posterUrl', 'backdropUrl', 'logoUrl', 'trailerUrl', 'backdrops', 'posters', 'genres', 'genreSlugs',
  'countries', 'countrySlugs', 'castNames', 'directors', 'castDetails', 'quality', 'lang', 'episodeCurrent', 'status',
  'originalLanguage', 'provider', 'modifiedAt', 'syncedAt',
]);

/** Escapes the LIKE wildcards of a user's text so it is matched literally. */
const likeLiteral = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`);

/** "thuyết minh" / "Thuyết Minh" / "thuyet-minh" -> "thuyet-minh" */
function languageKey(lang: string): string {
  return lang.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().trim().replace(/\s+/g, '-');
}

/** Empty, whitespace, or the literal 'undefined' / 'null' a client sends for a missing id. */
const isBlank = (s: string | null | undefined) => !s || s.trim() === '' || s === 'undefined' || s === 'null';

const isDigits = (s: string) => /^\d+$/.test(s);

/** Names and slugs are stored as two parallel columns; a missing slug becomes ''. */
const zipTaxa = (names: string[] = [], slugs: string[] = []): Taxon[] =>
  names.map((name, i) => ({ name, slug: slugs[i] ?? '' }));

/** PostgreSQL implementation of the catalog ports (reader + writer) over the `movies` table. */
@Injectable()
export class PrismaMovieCatalog implements MovieCatalogReaderPort, MovieCatalogWriterPort {
  private readonly logger = new Logger(PrismaMovieCatalog.name);

  constructor(private readonly prisma: PrismaService) {}

  // ---------------------------------------------------------------- reader

  async find(identifier: string): Promise<Movie | null> {
    const id = identifier?.trim();
    if (!id) return null;
    const row = await this.prisma.movie.findFirst({
      where: { ...(isDigits(id) ? { externalId: id, slug: { not: null } } : { slug: id }), ...VISIBLE_MOVIE },
      select: DETAIL_SELECT,
    });
    return row ? rowToMovie(row) : null;
  }

  async findById(id: string): Promise<Movie | null> {
    if (isBlank(id)) return null;
    const row = await this.prisma.movie.findUnique({ where: { id, ...VISIBLE_MOVIE }, select: DETAIL_SELECT });
    return row ? rowToMovie(row) : null;
  }

  async findByExternalId(externalId: string): Promise<Movie | null> {
    if (isBlank(externalId)) return null;
    const row = await this.prisma.movie.findFirst({
      where: { externalId, ...VISIBLE_MOVIE },
      orderBy: { exclusiveOnly: 'asc' },
      select: DETAIL_SELECT,
    });
    return row ? rowToMovie(row) : null;
  }

  async listBilingualSlugs(): Promise<string[]> {
    const rows = await this.prisma.movie.findMany({ where: { isBilingual: true }, select: { slug: true } });
    return rows.map((r) => r.slug).filter((s): s is string => !!s);
  }

  async findIdBySlug(slug: string): Promise<string | null> {
    if (!slug?.trim()) return null;
    const row = await this.prisma.movie.findFirst({ where: { slug }, select: { id: true } });
    return row?.id ?? null;
  }

  async list(query: CatalogQuery): Promise<CatalogPage<Movie>> {
    const page = Math.max(1, query.page || 1);
    const limit = query.limit || 18;
    const where = this.conditions(query);
    const text = query.text?.trim();

    // One round trip: count(*) OVER () is computed before LIMIT/OFFSET, so every row carries the full total.
    const offset = (page - 1) * limit;
    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT ${COLUMNS}, count(*) OVER () AS "total" FROM public.movies WHERE ${where}
      ORDER BY ${text ? Prisma.sql`CASE WHEN public.f_unaccent(title) ILIKE public.f_unaccent(${likeLiteral(text) + '%'}) THEN 0 ELSE 1 END,` : Prisma.empty}
               "modifiedAt" DESC NULLS LAST, "createdAt" DESC
      LIMIT ${limit} OFFSET ${offset}`);

    let total: number;
    if (rows.length) {
      total = Number(rows[0].total);
    } else if (offset === 0) {
      total = 0;
    } else {
      // page beyond the end: no row to read the total from
      const [{ count }] = await this.prisma.$queryRaw<{ count: bigint }[]>(
        Prisma.sql`SELECT count(*) AS count FROM public.movies WHERE ${where}`,
      );
      total = Number(count);
    }

    return { items: rows.map(rowToMovie), total, page, totalPages: Math.max(1, Math.ceil(total / limit)) };
  }

  async listExclusive(page: number, limit: number): Promise<CatalogPage<Movie>> {
    const where = { isActive: true, movie: { slug: { not: null } } };
    const [links, total] = await Promise.all([
      this.prisma.exclusiveMovie.findMany({
        where, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], skip: (page - 1) * limit, take: limit, select: { movieId: true },
      }),
      this.prisma.exclusiveMovie.count({ where }),
    ]);
    const items = await this.findByIds(links.map((l) => l.movieId), { includeExclusive: true });
    return { items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) };
  }

  async listTop(limit: number): Promise<Movie[]> {
    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT ${COLUMNS} FROM public.movies WHERE ${BROWSABLE}
      ORDER BY "viewCount" DESC, "createdAt" DESC LIMIT ${limit}`);
    return rows.map(rowToMovie);
  }

  async findByIds(ids: string[], options: { includeExclusive?: boolean } = {}): Promise<Movie[]> {
    if (!ids?.length) return [];
    const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
      SELECT ${COLUMNS} FROM public.movies WHERE id IN (${Prisma.join(ids)}) AND ${options.includeExclusive ? VISIBLE : BROWSABLE}`);
    const byId = new Map(rows.map((r) => [r.id as string, rowToMovie(r)]));
    return ids.map((id) => byId.get(id)).filter((m): m is Movie => !!m);
  }

  async getCast(identifier: string): Promise<CastMember[]> {
    const id = identifier?.trim();
    if (!id) return [];
    const row = await this.prisma.movie.findFirst({
      where: { ...(isDigits(id) ? { externalId: id, slug: { not: null } } : { slug: id }), ...VISIBLE_MOVIE },
      select: { castDetails: true, castNames: true },
    });
    if (!row) return [];

    if (Array.isArray(row.castDetails) && row.castDetails.length > 0) {
      return (row.castDetails as any[]).map((c, i) => ({
        id: c.id,
        name: c.name,
        originalName: c.originalName ?? c.name,
        character: c.character ?? '',
        profileUrl: c.profileUrl ?? null,
        order: c.order ?? i,
      }));
    }
    return (row.castNames ?? []).map((name, i) => ({
      id: i,
      name,
      originalName: name,
      character: 'Actor',
      profileUrl: null,
      order: i,
    }));
  }

  private conditions(q: CatalogQuery): Prisma.Sql {
    const text = q.text?.trim();
    const parts: Prisma.Sql[] = [Prisma.sql`slug IS NOT NULL`, text ? VISIBLE : BROWSABLE];

    if (text) {
      const like = `%${likeLiteral(text)}%`;
      parts.push(Prisma.sql`(public.f_unaccent(title) ILIKE public.f_unaccent(${like}) OR public.f_unaccent("originalTitle") ILIKE public.f_unaccent(${like}) OR slug ILIKE ${like})`);
    }
    if (q.genres?.length) parts.push(Prisma.sql`"genreSlugs" @> ${q.genres}::text[]`);
    if (q.countries?.length) parts.push(Prisma.sql`"countrySlugs" && ${q.countries}::text[]`);
    if (q.type && TYPE_CONDITIONS[q.type]) parts.push(TYPE_CONDITIONS[q.type]);
    if (q.yearFrom) parts.push(Prisma.sql`year >= ${q.yearFrom}`);
    if (q.yearTo) parts.push(Prisma.sql`year <= ${q.yearTo}`);

    const langs = (q.languages ?? []).map((l) => LANGUAGE_CONDITIONS[languageKey(l)]).filter(Boolean);
    if (langs.length) parts.push(Prisma.sql`(${Prisma.join(langs, ' OR ')})`);

    return Prisma.join(parts, ' AND ');
  }

  // ---------------------------------------------------------------- writer

  async findBySlug(slug: string): Promise<MovieRecord | null> {
    if (!slug?.trim()) return null;
    const row: any = await this.prisma.movie.findFirst({ where: { slug }, select: RECORD_SELECT });
    return row ? this.rowToRecord(row) : null;
  }

  async upsert(record: MovieRecord): Promise<{ id: string; created: boolean }> {
    const existing = await this.prisma.movie.findFirst({ where: { slug: record.slug }, select: { id: true } });
    // This record comes from KKPhim, so the movie is no longer one that only our CMS has.
    const data = { ...this.recordToColumns(record), exclusiveOnly: false };

    let id: string;
    if (existing) {
      await this.prisma.movie.update({ where: { id: existing.id }, data: data as any });
      id = existing.id;
    } else {
      id = uuidv4();
      await this.prisma.movie.create({ data: { id, ...data } as any });
    }
    await this.linkActors(id, record.cast);
    return { id, created: !existing };
  }

  async createExclusive(record: MovieRecord): Promise<string> {
    const id = uuidv4();
    await this.prisma.movie.create({ data: { id, ...this.recordToColumns(record), exclusiveOnly: true } as any });
    return id;
  }

  async findUnsynced(limit: number): Promise<{ id: string; slug: string }[]> {
    const rows = await this.prisma.movie.findMany({
      where: { provider: 'kkphim', slug: { not: null }, syncedAt: null },
      orderBy: { modifiedAt: { sort: 'desc', nulls: 'last' } },
      take: limit,
      select: { id: true, slug: true },
    });
    return rows.map((r) => ({ id: r.id, slug: r.slug as string }));
  }

  async markSynced(id: string, at: Date = new Date()): Promise<void> {
    await this.prisma.movie.update({ where: { id }, data: { syncedAt: at } });
  }

  async assignSlug(id: string, slug: string): Promise<void> {
    await this.prisma.movie.update({ where: { id }, data: { slug, updatedAt: new Date() } });
  }

  // --------------------------------------------------------------- helpers

  private rowToRecord(row: any): MovieRecord {
    const u = <T>(v: T | null | undefined): T | undefined => v ?? undefined;
    return {
      id: row.id,
      slug: row.slug,
      tmdbId: u(row.externalId),
      imdbId: u(row.imdbId),
      title: row.title,
      originalTitle: u(row.originalTitle),
      mediaType: row.mediaType === MediaType.TV ? 'tv' : 'movie',
      kind: u(row.kkType),
      description: u(row.description),
      year: u(row.year),
      releaseDate: u(row.releaseDate),
      duration: u(row.duration),
      rating: u(row.rating),
      posterUrl: u(row.posterUrl),
      backdropUrl: u(row.backdropUrl),
      logoUrl: row.logoUrl || undefined,
      trailerUrl: u(row.trailerUrl),
      backdrops: row.backdrops ?? [],
      posters: row.posters ?? [],
      genres: zipTaxa(row.genres, row.genreSlugs),
      countries: zipTaxa(row.countries, row.countrySlugs),
      castNames: row.castNames ?? [],
      directors: row.directors ?? [],
      cast: Array.isArray(row.castDetails) ? (row.castDetails as any[]).map((c, i) => ({
        id: c.id,
        name: c.name,
        originalName: c.originalName ?? c.name,
        character: c.character ?? '',
        profileUrl: c.profileUrl ?? null,
        order: c.order ?? i,
      })) : [],
      quality: u(row.quality),
      lang: u(row.lang),
      episodeCurrent: u(row.episodeCurrent),
      status: row.status === 'complete' || row.status === 'ongoing' ? row.status : undefined,
      originalLanguage: u(row.originalLanguage),
      provider: row.provider,
      modifiedAt: u(row.modifiedAt),
      syncedAt: row.syncedAt ?? null,
    };
  }

  /** Columns of a record. Undefined fields are left out so the column keeps its value; arrays are always written. */
  private recordToColumns(r: MovieRecord): Record<string, unknown> {
    const d: Record<string, unknown> = {
      slug: r.slug,
      title: r.title,
      provider: r.provider,
      mediaType: r.mediaType === 'tv' ? MediaType.TV : MediaType.MOVIE,
      genres: r.genres.map((t) => t.name),
      genreSlugs: r.genres.map((t) => t.slug),
      countries: r.countries.map((t) => t.name),
      countrySlugs: r.countries.map((t) => t.slug),
      castNames: r.castNames,
      directors: r.directors,
      backdrops: r.backdrops,
      posters: r.posters,
    };
    const optional: Record<string, unknown> = {
      externalId: r.tmdbId,
      imdbId: r.imdbId,
      originalTitle: r.originalTitle,
      kkType: r.kind,
      description: r.description,
      year: r.year,
      releaseDate: r.releaseDate,
      duration: r.duration,
      rating: r.rating,
      posterUrl: r.posterUrl,
      backdropUrl: r.backdropUrl,
      logoUrl: r.logoUrl,
      trailerUrl: r.trailerUrl,
      quality: r.quality,
      lang: r.lang,
      episodeCurrent: r.episodeCurrent,
      status: r.status,
      originalLanguage: r.originalLanguage,
      modifiedAt: r.modifiedAt,
      updatedAt: r.modifiedAt,
      syncedAt: r.syncedAt,
    };
    for (const [k, v] of Object.entries(optional)) if (v !== undefined) d[k] = v;
    // an empty cast (a stub from the list) must not wipe a stored one
    if (r.cast.length) d.castDetails = r.cast.map(({ actorName: _actorName, ...member }) => member);
    return d;
  }

  /** Links the Actor profiles of the cast to the movie. Best effort: a failure is logged and never fails the upsert. */
  private async linkActors(movieId: string, cast: CastMember[]): Promise<void> {
    const members = cast.filter((m) => !!m.actorName?.trim());
    if (!members.length) return;
    try {
      const actors = await this.prisma.$transaction(
        members.map((m) =>
          this.prisma.actor.upsert({
            where: { externalId: String(m.id) },
            // a missing photo must not wipe one the actor already has
            update: { name: m.actorName as string, ...(m.profileUrl ? { profileUrl: m.profileUrl } : {}) },
            create: { externalId: String(m.id), name: m.actorName as string, profileUrl: m.profileUrl, alternativeNames: [] },
            select: { id: true },
          }),
        ),
      );
      await this.prisma.movie.update({
        where: { id: movieId },
        data: { actors: { set: actors.map((a: { id: string }) => ({ id: a.id })) } },
      });
    } catch (error: any) {
      this.logger.error(`Linking actors failed for movie ${movieId}: ${error.message}`);
    }
  }
}
