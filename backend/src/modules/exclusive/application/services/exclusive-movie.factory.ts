import { ConflictException, Inject, Injectable, Logger } from '@nestjs/common';
import { ImageService } from '@/modules/image/application';
import {
  MOVIE_CATALOG_WRITER,
  MOVIE_VECTORS,
  MovieCatalogWriterPort,
  MovieVectorsPort,
  TEXT_EMBEDDER,
  TextEmbedderPort,
} from '@/modules/movie/domain';
import { ImageKind, managedKindOf } from '@/shared/utils/image-path';
import { CmsMovie, EXCLUSIVE_LINK_REPOSITORY, ExclusiveLinkRepositoryPort } from '../../domain';

const MAX_EMBEDDED_TEXT = 8000;

/** Makes a catalog movie out of one that only our CMS has. */
@Injectable()
export class ExclusiveMovieFactory {
  private readonly logger = new Logger(ExclusiveMovieFactory.name);

  constructor(
    @Inject(EXCLUSIVE_LINK_REPOSITORY) private readonly links: ExclusiveLinkRepositoryPort,
    @Inject(MOVIE_CATALOG_WRITER) private readonly catalog: MovieCatalogWriterPort,
    @Inject(TEXT_EMBEDDER) private readonly embedder: TextEmbedderPort,
    @Inject(MOVIE_VECTORS) private readonly vectors: MovieVectorsPort,
    private readonly images: ImageService,
  ) {}

  /** Returns the id of the new movie. Refuses one the catalog seems to have, unless [createAnyway]. */
  async create(movie: CmsMovie, createAnyway: boolean): Promise<string> {
    const movies = await this.links.findSameMovies(movie.slug, movie.tmdbId);
    const slugTaken = movies.some((m) => m.slug === movie.slug);
    // The same TMDB id may be another season of the series; the same slug is the same page.
    if (slugTaken || (movies.length && !createAnyway)) {
      throw new ConflictException({
        success: false,
        code: 'MOVIE_EXISTS',
        message: 'Danh mục đã có phim này',
        movies,
        canCreateAnyway: !slugTaken,
      });
    }

    const [posterUrl, backdropUrl, logoUrl] = await Promise.all([
      this.copyImage(movie.posterUrl, movie.slug, 'poster'),
      this.copyImage(movie.backdropUrl, movie.slug, 'backdrop'),
      this.copyImage(movie.logoUrl, movie.slug, 'logo'),
    ]);
    const now = new Date();
    const isSeries = movie.tmdbType ? movie.tmdbType === 'tv' : !!movie.type && movie.type !== 'single';
    const id = await this.catalog.createExclusive({
      slug: movie.slug,
      title: movie.name,
      originalTitle: movie.originName ?? undefined,
      tmdbId: movie.tmdbId ?? undefined,
      mediaType: isSeries ? 'tv' : 'movie',
      kind: movie.type ?? undefined,
      description: movie.overview ?? undefined,
      year: movie.year ?? undefined,
      releaseDate: releaseDateOf(movie),
      duration: movie.runtime ?? undefined,
      rating: movie.voteAverage || undefined,
      posterUrl,
      backdropUrl,
      logoUrl,
      genres: movie.genres,
      countries: movie.countries,
      castNames: [],
      directors: [],
      cast: [],
      backdrops: [],
      posters: [],
      episodeCurrent: isSeries ? `Tập ${movie.hostedEpisodes}` : 'Full',
      provider: 'cms',
      modifiedAt: now,
      syncedAt: now,
    });
    void this.embed(id, movie);
    return id;
  }

  /** Our own copy of a CMS picture. Never the CMS address itself: that one changes and may be off. */
  private async copyImage(url: string | null, slug: string, kind: ImageKind): Promise<string | undefined> {
    const stored = await this.images.processExternalImageUrl(url, slug, kind).catch(() => null);
    if (stored && managedKindOf(stored) === kind && !/^https?:/i.test(stored)) return stored;
    if (url) this.logger.warn(`No ${kind} copied for ${slug}`);
    return undefined;
  }

  /** Lets the search by description find the movie. Best effort: it is found by title either way. */
  private async embed(id: string, movie: CmsMovie): Promise<void> {
    try {
      const text = [movie.name, movie.originName, movie.genres.map((g) => g.name).join(', '), movie.overview]
        .filter(Boolean)
        .join('\n')
        .slice(0, MAX_EMBEDDED_TEXT);
      await this.vectors.upsertPoints([{ id, vector: await this.embedder.embedText(text) }]);
    } catch (error) {
      this.logger.warn(`No embedding for movie ${id}: ${(error as Error).name}`);
    }
  }
}

function releaseDateOf({ releaseDate, year }: CmsMovie): Date | undefined {
  if (releaseDate) return new Date(releaseDate);
  return year ? new Date(Date.UTC(year, 0, 1)) : undefined;
}
