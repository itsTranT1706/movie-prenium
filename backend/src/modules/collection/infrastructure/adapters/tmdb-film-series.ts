import { Injectable } from '@nestjs/common';
import { TMDBApiClient, TMDBConfigService, TmdbMovie } from '@/shared/infrastructure/tmdb';
import { FilmSeries, FilmSeriesPort, MovieToFile } from '../../domain';

const yearOf = (date?: Date | string | null) => (date ? new Date(date).getFullYear() : null);

@Injectable()
export class TmdbFilmSeries implements FilmSeriesPort {
  constructor(
    private readonly tmdb: TMDBApiClient,
    private readonly config: TMDBConfigService,
  ) {}

  async seriesOf(film: MovieToFile): Promise<FilmSeries | null> {
    const link = (await this.find(film))?.belongs_to_collection;
    if (!link) return null;
    const series = await this.tmdb.getCollection(link.id);
    return {
      tmdbId: String(series.id),
      name: series.name,
      overview: series.overview || null,
      posterUrl: this.config.getImageUrl(series.poster_path),
      backdropUrl: this.config.getImageUrl(series.backdrop_path, 'w1280'),
      parts: (series.parts ?? []).map((part) => ({
        tmdbId: String(part.id),
        originalTitle: part.original_title || null,
        year: yearOf(part.release_date),
      })),
    };
  }

  private async find({ externalId, originalTitle, releaseDate }: MovieToFile): Promise<TmdbMovie | null> {
    const known = externalId && (await this.tmdb.getMovieDetails(externalId).catch(() => null));
    if (known) return known;
    const year = yearOf(releaseDate);
    if (!originalTitle || !year) return null;
    const { results } = await this.tmdb.searchMovies(originalTitle);
    const match = results.find((result) => Math.abs((yearOf(result.release_date) ?? 0) - year) <= 1);
    // Search results do not say which collection a film belongs to.
    return match ? this.tmdb.getMovieDetails(match.id) : null;
  }
}
