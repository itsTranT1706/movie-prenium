export const EMBEDDING_SIZE = 768;

/** The meaning of every movie as a vector. Without the store, search by description is off and all else works. */
export interface MovieVectorsPort {
  /** False means every search answers nothing, which callers may want to report rather than show as "no results". */
  readonly available: boolean;
  search(vector: number[], limit: number): Promise<{ id: string; score: number }[]>;
  getVector(id: string): Promise<number[] | null>;
  upsertPoints(points: { id: string; vector: number[] }[]): Promise<void>;
}

export const MOVIE_VECTORS = Symbol('MOVIE_VECTORS');
