import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { VISIBLE_MOVIE } from '@/shared/infrastructure/prisma/visible-movie';
import { foldText } from '@/shared/utils/fold-text';
import { CastMember, CatalogPage, CatalogQuery, Movie, MovieCatalogReaderPort } from '../../domain';
import { DETAIL_SELECT, MOVIE_CARD_COLUMNS, MovieRow, rowToMovie, toCast } from './movie-row.mapper';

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

/** The same shape as the relation has when Prisma reads it. */
const EXCLUSIVE = Prisma.sql`(SELECT json_build_object('isActive', x."isActive", 'info', x.info) FROM public.exclusive_movies x WHERE x."movieId" = movies.id)`;

const COLUMNS = Prisma.sql`${Prisma.raw(MOVIE_CARD_COLUMNS.map((c) => `"${c}"`).join(', '))}, ${EXCLUSIVE} AS "exclusive"`;

/** Escapes the LIKE wildcards of a user's text so it is matched literally. */
const likeLiteral = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`);

/** "thuyết minh" / "Thuyết Minh" / "thuyet-minh" -> "thuyet-minh" */
const languageKey = (lang: string): string => foldText(lang).replace(/\s+/g, '-');

/** Empty, whitespace, or the literal 'undefined' / 'null' a client sends for a missing id. */
const isBlank = (s: string | null | undefined) => !s || s.trim() === '' || s === 'undefined' || s === 'null';

const isDigits = (s: string) => /^\d+$/.test(s);

/** The catalog as the site reads it: the `movies` table of PostgreSQL. */
@Injectable()
export class PrismaMovieCatalogReader implements MovieCatalogReaderPort {
  constructor(private readonly prisma: PrismaService) {}

  async find(identifier: string): Promise<Movie | null> {
    const id = identifier.trim();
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
    if (!slug.trim()) return null;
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
    const rows = await this.prisma.$queryRaw<(MovieRow & { total: bigint })[]>(Prisma.sql`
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
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: { movieId: true },
      }),
      this.prisma.exclusiveMovie.count({ where }),
    ]);
    const items = await this.findByIds(
      links.map((l) => l.movieId),
      { includeExclusive: true },
    );
    return { items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) };
  }

  async findByIds(ids: string[], options: { includeExclusive?: boolean } = {}): Promise<Movie[]> {
    if (!ids.length) return [];
    const rows = await this.prisma.$queryRaw<MovieRow[]>(Prisma.sql`
      SELECT ${COLUMNS} FROM public.movies WHERE id IN (${Prisma.join(ids)}) AND ${options.includeExclusive ? VISIBLE : BROWSABLE}`);
    const byId = new Map(rows.map((r) => [r.id, rowToMovie(r)]));
    return ids.map((id) => byId.get(id)).filter((m): m is Movie => !!m);
  }

  async getCast(identifier: string): Promise<CastMember[]> {
    const id = identifier.trim();
    if (!id) return [];
    const row = await this.prisma.movie.findFirst({
      where: { ...(isDigits(id) ? { externalId: id, slug: { not: null } } : { slug: id }), ...VISIBLE_MOVIE },
      select: { castDetails: true, castNames: true },
    });
    if (!row) return [];

    const detailed = toCast(row.castDetails);
    if (detailed.length) return detailed;
    return row.castNames.map((name, i) => ({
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
      parts.push(
        Prisma.sql`(public.f_unaccent(title) ILIKE public.f_unaccent(${like}) OR public.f_unaccent("originalTitle") ILIKE public.f_unaccent(${like}) OR slug ILIKE ${like})`,
      );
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
}
