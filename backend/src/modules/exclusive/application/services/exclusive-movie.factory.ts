import { ConflictException, Inject, Injectable, Logger } from '@nestjs/common';
import { ImageService } from '@/modules/image/application';
import {
  MOVIE_CATALOG_WRITER,
  MOVIE_ENRICHER,
  MOVIE_VECTORS,
  MovieCatalogWriterPort,
  MovieCredits,
  MovieEnricherPort,
  MovieRecord,
  MovieVectorsPort,
  TEXT_EMBEDDER,
  TextEmbedderPort,
} from '@/modules/movie/domain';
import { rehostCastPhotos } from '@/modules/movie/application';
import { toFilmInfo } from '@/shared/domain';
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
    @Inject(MOVIE_ENRICHER) private readonly enricher: MovieEnricherPort,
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

    const now = new Date();
    const record = await this.recordOf(movie, movie.slug);
    const id = await this.catalog.createExclusive({ ...record, modifiedAt: now, syncedAt: now });
    void this.embed(id, movie);
    return id;
  }

  /** Writes the details the CMS has now to a movie made from it. It keeps its [slug]: people have links to its page. */
  async refresh(id: string, slug: string, movie: CmsMovie): Promise<boolean> {
    const updated = await this.catalog.updateExclusive(id, await this.recordOf(movie, slug));
    if (updated) void this.embed(id, movie);
    return updated;
  }

  private async recordOf(movie: CmsMovie, slug: string): Promise<MovieRecord> {
    const isSeries = isSeriesOf(movie);
    const [posterUrl, backdropUrl, logoUrl, { cast, directors }] = await Promise.all([
      this.copyImage(movie.posterUrl, slug, 'poster'),
      this.copyImage(movie.backdropUrl, slug, 'backdrop'),
      this.copyImage(movie.logoUrl, slug, 'logo'),
      this.creditsOf(movie, isSeries ? 'tv' : 'movie'),
    ]);
    return {
      slug,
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
      trailerUrl: /^https?:\/\//i.test(movie.trailerUrl ?? '') ? movie.trailerUrl! : undefined,
      genres: movie.genres,
      countries: movie.countries,
      castNames: cast.map((member) => member.actorName ?? member.name),
      directors,
      cast,
      backdrops: [],
      posters: [],
      ...hostedVideoOf(movie),
      provider: 'cms',
    };
  }

  /** Cast and directors come from TMDB, as for the rest of the catalog. A movie without them is still worth having. */
  private async creditsOf(movie: CmsMovie, mediaType: 'movie' | 'tv'): Promise<MovieCredits> {
    if (!movie.tmdbId) return { cast: [], directors: [] };
    try {
      const credits = await this.enricher.credits(movie.tmdbId, mediaType, movie.seasonNumber ?? undefined);
      return { ...credits, cast: await rehostCastPhotos(this.images, credits.cast) };
    } catch (error) {
      this.logger.warn(`No credits for ${movie.slug}: ${(error as Error).message}`);
      return { cast: [], directors: [] };
    }
  }

  /** Our own copy of a CMS picture. Never the CMS address itself: that one changes and may be off. */
  private async copyImage(url: string | null, slug: string, kind: ImageKind): Promise<string | undefined> {
    const stored = await this.images.processExternalImageUrl(url, imageName(url, slug), kind).catch(() => null);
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

const isSeriesOf = ({ tmdbType, type }: CmsMovie): boolean =>
  tmdbType ? tmdbType === 'tv' : !!type && type !== 'single';

/** The columns of a movie that change with its videos. */
export const hostedVideoOf = (movie: CmsMovie) => ({
  quality: toFilmInfo(movie.info)?.quality,
  episodeCurrent: isSeriesOf(movie) ? `Tập ${movie.hostedEpisodes}` : 'Full',
});

/** A copy that exists is reused, so another CMS file needs another name. */
function imageName(url: string | null, slug: string): string {
  const file = /\/assets\/([0-9a-f]{8})-/i.exec(url ?? '')?.[1];
  return file ? `${slug}-${file.toLowerCase()}` : slug;
}

function releaseDateOf({ releaseDate, year }: CmsMovie): Date | undefined {
  if (releaseDate) return new Date(releaseDate);
  return year ? new Date(Date.UTC(year, 0, 1)) : undefined;
}
