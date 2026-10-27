import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Result } from '@/shared/domain';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { Movie } from '../../domain';
import { MOVIE_READ_COLUMNS, rowToMovie } from '../../infrastructure/adapters/movie-row.mapper';

export interface FilterMoviesDto {
  search?: string;
  /** KKPhim category slugs; a movie must have all of them. */
  genres?: string[];
  /** KKPhim country slugs; a movie must have any of them. */
  countries?: string[];
  yearFrom?: number;
  yearTo?: number;
  languages?: string[];
  type?: string;
  page?: number;
  limit?: number;
}

/** List types of the site (`/danh-sach/{type}` on KKPhim) as a condition on the stored columns. */
const TYPE_CONDITIONS: Record<string, Prisma.Sql> = {
  'phim-bo': Prisma.sql`"kkType" = 'series'`,
  'phim-le': Prisma.sql`"kkType" = 'single'`,
  'hoat-hinh': Prisma.sql`"kkType" = 'hoathinh'`,
  'tv-shows': Prisma.sql`"kkType" = 'tvshows'`,
  'phim-vietsub': Prisma.sql`unaccent(lang) ILIKE '%vietsub%'`,
  'phim-thuyet-minh': Prisma.sql`unaccent(lang) ILIKE '%thuyet minh%'`,
  'phim-long-tieng': Prisma.sql`unaccent(lang) ILIKE '%long tieng%'`,
};

const LANGUAGE_CONDITIONS: Record<string, Prisma.Sql> = {
  vietsub: Prisma.sql`unaccent(lang) ILIKE '%vietsub%'`,
  'thuyet-minh': Prisma.sql`unaccent(lang) ILIKE '%thuyet minh%'`,
  'long-tieng': Prisma.sql`unaccent(lang) ILIKE '%long tieng%'`,
};

const COLUMNS = Prisma.raw(MOVIE_READ_COLUMNS.map((c) => `"${c}"`).join(', '));

/** Escapes the LIKE wildcards of a user's text so it is matched literally. */
const likeLiteral = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`);

/** "thuyết minh" / "Thuyết Minh" / "thuyet-minh" -> "thuyet-minh" */
function languageKey(lang: string): string {
  return lang.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().trim().replace(/\s+/g, '-');
}

/**
 * Lists/filters the stored catalog. Read-only and database-only: the sync cron is the only thing that brings movies in,
 * a movie it has not stored yet is simply not listed.
 */
@Injectable()
export class FilterMoviesUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    filters: FilterMoviesDto,
  ): Promise<Result<{ movies: Movie[]; total: number; page: number; totalPages: number }>> {
    try {
      const page = Math.max(1, filters.page || 1);
      const limit = filters.limit || 18;
      const where = this.conditions(filters);
      const search = filters.search?.trim();

      const rows = await this.prisma.$queryRaw<any[]>(Prisma.sql`
        SELECT ${COLUMNS} FROM public.movies WHERE ${where}
        ORDER BY ${search ? Prisma.sql`CASE WHEN unaccent(title) ILIKE unaccent(${likeLiteral(search) + '%'}) THEN 0 ELSE 1 END,` : Prisma.empty}
                 "modifiedAt" DESC NULLS LAST, "createdAt" DESC
        LIMIT ${limit} OFFSET ${(page - 1) * limit}`);
      const [{ count }] = await this.prisma.$queryRaw<{ count: bigint }[]>(
        Prisma.sql`SELECT count(*) AS count FROM public.movies WHERE ${where}`,
      );
      const total = Number(count);

      return Result.ok({ movies: rows.map(rowToMovie), total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
    } catch (error) {
      return Result.fail(error as Error);
    }
  }

  private conditions(f: FilterMoviesDto): Prisma.Sql {
    const parts: Prisma.Sql[] = [Prisma.sql`slug IS NOT NULL`];

    const search = f.search?.trim();
    if (search) {
      const like = `%${likeLiteral(search)}%`;
      parts.push(Prisma.sql`(unaccent(title) ILIKE unaccent(${like}) OR unaccent("originalTitle") ILIKE unaccent(${like}) OR slug ILIKE ${like})`);
    }
    if (f.genres?.length) parts.push(Prisma.sql`"genreSlugs" @> ${f.genres}::text[]`);
    if (f.countries?.length) parts.push(Prisma.sql`"countrySlugs" && ${f.countries}::text[]`);
    if (f.type && TYPE_CONDITIONS[f.type]) parts.push(TYPE_CONDITIONS[f.type]);
    if (f.yearFrom) parts.push(Prisma.sql`year >= ${f.yearFrom}`);
    if (f.yearTo) parts.push(Prisma.sql`year <= ${f.yearTo}`);

    const langs = (f.languages ?? []).map((l) => LANGUAGE_CONDITIONS[languageKey(l)]).filter(Boolean);
    if (langs.length) parts.push(Prisma.sql`(${Prisma.join(langs, ' OR ')})`);

    return Prisma.join(parts, ' AND ');
  }
}
