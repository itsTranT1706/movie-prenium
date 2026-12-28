import { Prisma } from '@prisma/client';

/** Movies a user may open: all of them except the CMS-only ones whose link to the CMS is missing or switched off. */
export const VISIBLE_MOVIE = {
  OR: [{ exclusiveOnly: false }, { exclusive: { isActive: true } }],
} satisfies Prisma.MovieWhereInput;

/** For rows that point at a movie, or at none (banners and hand-picked lists). */
export const POINTS_AT_VISIBLE_MOVIE = { OR: [{ movieId: null }, { movie: VISIBLE_MOVIE }] };

/** Selects what `isExclusiveRow` needs. */
export const EXCLUSIVE_SELECT = { exclusive: { select: { isActive: true } } } satisfies Prisma.MovieSelect;

/** True when we host this movie ourselves (the "Đặc quyền" badge). */
export const isExclusiveRow = (row: { exclusive?: { isActive: boolean } | null } | null | undefined): boolean =>
  row?.exclusive?.isActive ?? false;
