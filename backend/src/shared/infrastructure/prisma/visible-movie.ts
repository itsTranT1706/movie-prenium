import { Prisma } from '@prisma/client';
import { FilmInfo, toFilmInfo } from '@/shared/domain';

/** Movies a user may open: all of them except the CMS-only ones whose link to the CMS is missing or switched off. */
export const VISIBLE_MOVIE = {
  OR: [{ exclusiveOnly: false }, { exclusive: { isActive: true } }],
} satisfies Prisma.MovieWhereInput;

/** For rows that point at a movie, or at none (banners and hand-picked lists). */
export const POINTS_AT_VISIBLE_MOVIE = { OR: [{ movieId: null }, { movie: VISIBLE_MOVIE }] };

/** Selects what `exclusiveOf` needs. */
export const EXCLUSIVE_SELECT = { exclusive: { select: { isActive: true, info: true } } } satisfies Prisma.MovieSelect;

export interface ExclusiveRow {
  exclusive?: { isActive: boolean; info?: unknown } | null;
}

/** Whether we host this movie ourselves (the "Đặc quyền" badge), and what our CMS knows about it. */
export function exclusiveOf(row: ExclusiveRow | null | undefined): { isExclusive: boolean; info?: FilmInfo } {
  const isExclusive = row?.exclusive?.isActive ?? false;
  return { isExclusive, info: (isExclusive && toFilmInfo(row?.exclusive?.info)) || undefined };
}
