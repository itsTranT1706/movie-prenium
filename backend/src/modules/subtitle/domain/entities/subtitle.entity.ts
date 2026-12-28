export interface Subtitle {
  id: string;
  movieId: string;
  /** Null for a film. */
  episodeNumber: number | null;
  language: string;
  label: string;
  url: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type NewSubtitle = Omit<Subtitle, 'id' | 'createdAt' | 'updatedAt'>;
