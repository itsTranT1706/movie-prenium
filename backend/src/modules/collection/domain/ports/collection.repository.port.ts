import type { CollectionEntity } from '../entities/collection.entity';

export interface CollectionRepositoryPort {
  findByTmdbId(tmdbId: string): Promise<CollectionEntity | null>;
  findByName(name: string): Promise<CollectionEntity | null>;
  upsert(collection: Partial<CollectionEntity>): Promise<CollectionEntity>;
  addMovieToCollection(
    collectionId: string,
    movieId: string,
    order: number,
  ): Promise<void>;
  getCollectionForMovie(movieId: string): Promise<
    | (CollectionEntity & {
        movies: {
          id: string;
          title: string;
          posterUrl: string | null;
          slug: string | null;
          order: number;
        }[];
      })
    | null
  >;
}
