import type { MovieCard } from '@/shared/domain';

/** A favourite can also ask for alerts. Each alert is switched on its own. */
export type Alert = 'notifyOnNewEpisode' | 'notifyWhenAvailable';

export interface Favorite {
  id: string;
  userId: string;
  movieId: string;
  notifyOnNewEpisode: boolean;
  notifyWhenAvailable: boolean;
  /** How far the wait for a release has come. */
  availabilityStatus: 'PENDING' | 'NOTIFIED' | 'DISMISSED';
  createdAt: Date;
}

export type FavoriteWithMovie = Favorite & { movie: MovieCard };
export type FavoriteChanges = Partial<Pick<Favorite, Alert | 'availabilityStatus'>>;
