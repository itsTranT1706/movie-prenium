import type { ClientPlatform } from '../rules/client-platform';

export interface View {
  userId: string;
  movieId: string;
  /** Null for a film. */
  episodeNumber: number | null;
  platform: ClientPlatform;
}

export interface ViewProgress {
  userId: string;
  movieId: string;
  episodeNumber: number | null;
  watchedTime: number;
  duration: number;
}
