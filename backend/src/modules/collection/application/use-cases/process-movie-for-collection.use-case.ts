import { Inject, Injectable, Logger } from '@nestjs/common';
import { ImageService } from '@/modules/image/application';
import { slugify } from '@/shared/utils/slugify';
import {
  Collection,
  COLLECTION_REPOSITORY,
  CollectionRepositoryPort,
  FILM_SERIES,
  FilmSeries,
  FilmSeriesPort,
  MovieToFile,
  parseSeasonTitle,
} from '../../domain';

/** Puts a saved movie next to its siblings: the seasons of a show by name, the films of a series as TMDB groups them. */
@Injectable()
export class ProcessMovieForCollectionUseCase {
  private readonly logger = new Logger(ProcessMovieForCollectionUseCase.name);

  constructor(
    @Inject(COLLECTION_REPOSITORY) private readonly collections: CollectionRepositoryPort,
    @Inject(FILM_SERIES) private readonly series: FilmSeriesPort,
    private readonly images: ImageService,
  ) {}

  /** Never throws: a movie without its collection is still a movie. */
  async execute(movieId: string): Promise<void> {
    try {
      const movie = await this.collections.findMovieToFile(movieId);
      if (movie) await (movie.mediaType === 'TV' ? this.fileSeason(movie) : this.fileFilm(movie));
    } catch (error) {
      this.logger.warn(`No collection for ${movieId}: ${(error as Error).message}`);
    }
  }

  private async fileSeason(movie: MovieToFile): Promise<void> {
    const { name, season } = parseSeasonTitle(movie.originalTitle || movie.title);
    const collection =
      (await this.collections.findByName(name)) ??
      (await this.collections.upsert({
        name,
        slug: slugify(name),
        posterUrl: movie.posterUrl ?? undefined,
        backdropUrl: movie.backdropUrl ?? undefined,
        description: movie.description ?? undefined,
        tmdbId: movie.externalId ? `tv-${movie.externalId}` : undefined,
      }));
    await this.collections.addMovie(collection.id, movie.id, season ?? 1);
  }

  private async fileFilm(movie: MovieToFile): Promise<void> {
    const series = await this.series.seriesOf(movie);
    if (!series) return;
    const collection = await this.store(series);
    const own = series.parts.find((part) => part.tmdbId === movie.externalId);
    // In a series the year gives the order.
    const year = own?.year ?? movie.releaseDate?.getFullYear() ?? 0;
    await this.collections.addMovie(collection.id, movie.id, year);
    for (const part of series.parts) {
      const sibling = part === own ? null : await this.collections.findFilm(part);
      if (sibling && sibling !== movie.id) await this.collections.addMovie(collection.id, sibling, part.year ?? 0);
    }
  }

  private async store(series: FilmSeries): Promise<Collection> {
    // Our own copies only; undefined leaves the column as it is.
    const copy = async (kind: 'poster' | 'backdrop', url?: string) =>
      (url && (await this.images.rehostToKey(url, `collections/${kind}/${series.tmdbId}.webp`))) || undefined;
    return this.collections.upsert({
      tmdbId: `col-${series.tmdbId}`,
      name: series.name,
      slug: slugify(series.name),
      posterUrl: await copy('poster', series.posterUrl),
      backdropUrl: await copy('backdrop', series.backdropUrl),
      description: series.overview ?? undefined,
    });
  }
}
