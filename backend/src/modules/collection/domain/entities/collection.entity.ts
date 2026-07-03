export interface CollectionEntity {
  id: string;
  tmdbId: string | null;
  name: string;
  slug: string;
  description: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}
