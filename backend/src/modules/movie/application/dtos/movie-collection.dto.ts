import { Movie } from '../../domain';

export class MovieCollectionDTO {
  id: number;
  name: string;
  overview?: string;
  posterPath?: string;
  backdropPath?: string;
  parts: Movie[];

  constructor(init?: Partial<MovieCollectionDTO>) {
    Object.assign(this, init);
  }
}
