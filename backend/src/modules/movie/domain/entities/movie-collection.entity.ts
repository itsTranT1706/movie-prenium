import { Movie } from './movie.entity';

export class MovieCollection {
  id: number;
  name: string;
  overview?: string;
  posterPath?: string;
  backdropPath?: string;
  parts: Movie[];

  constructor(init?: Partial<MovieCollection>) {
    Object.assign(this, init);
  }
}
