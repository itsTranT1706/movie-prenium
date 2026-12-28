import type { FilmSeries, MovieToFile } from '../entities/collection.entity';

export interface FilmSeriesPort {
  /** The series a film belongs to; null when it stands alone or nobody knows it. Throws when TMDB does not answer. */
  seriesOf(film: MovieToFile): Promise<FilmSeries | null>;
}

export const FILM_SERIES = Symbol('FILM_SERIES');
