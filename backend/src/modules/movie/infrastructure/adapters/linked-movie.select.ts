import { Prisma } from '@prisma/client';
import { MOVIE_CARD_SELECT } from '@/shared/infrastructure/prisma/movie-card.select';
import { isExclusiveRow } from '@/shared/infrastructure/prisma/visible-movie';
import { LinkedMovie } from '../../domain';

const { description: _d, trailerUrl: _t, ...CARD } = MOVIE_CARD_SELECT;
export const LINKED_MOVIE_SELECT = { ...CARD, provider: true, viewCount: true } satisfies Prisma.MovieSelect;

export const toLinkedMovie = ({
  exclusive,
  ...movie
}: Prisma.MovieGetPayload<{ select: typeof LINKED_MOVIE_SELECT }>): LinkedMovie => ({
  ...movie,
  isExclusive: isExclusiveRow({ exclusive }),
});
