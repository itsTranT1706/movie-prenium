import { BadRequestException, ConflictException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ImageService } from '@/modules/image/image.service';
import { MOVIE_CATALOG_WRITER, MovieCatalogWriterPort } from '@/modules/movie/domain';
import { GeminiEmbeddingService } from '@/modules/movie/infrastructure/services/gemini-embedding.service';
import { MovieCacheService } from '@/modules/movie/infrastructure/services/movie-cache.service';
import { QdrantService } from '@/modules/movie/infrastructure/services/qdrant.service';
import { ImageKind, managedKindOf } from '@/shared/infrastructure/cdn/cdn.util';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { CMS_VIDEO, CmsMovie, CmsVideoPort } from './cms-video.port';
import { fromCms } from './cms-errors';

const MOVIE_REF = { id: true, slug: true, title: true, originalTitle: true, posterUrl: true, year: true, externalId: true } as const;
const LINK = { id: true, cmsMovieId: true, movieId: true, isActive: true, linkedBy: true, createdAt: true, movie: { select: MOVIE_REF } } as const;

export interface LinkInput { cmsMovieId: string; movieId?: string; createAnyway?: boolean }

/** Links movies of our own CMS to the catalog. Every change clears the movie cache, which holds pages for up to an hour. */
@Injectable()
export class ExclusiveAdminService {
  private readonly logger = new Logger(ExclusiveAdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(CMS_VIDEO) private readonly cms: CmsVideoPort,
    @Inject(MOVIE_CATALOG_WRITER) private readonly catalog: MovieCatalogWriterPort,
    private readonly images: ImageService,
    private readonly cache: MovieCacheService,
    private readonly gemini: GeminiEmbeddingService,
    private readonly qdrant: QdrantService,
  ) {}

  /** A page of CMS movies, each with its link or, when it has none, the catalog movie of the same slug. */
  async listCmsMovies(query: { search?: string; page?: number }) {
    const page = await fromCms(this.cms.listMovies(query));
    const [links, sameSlug] = await Promise.all([
      this.prisma.exclusiveMovie.findMany({ where: { cmsMovieId: { in: page.items.map((i) => i.id) } }, select: LINK }),
      this.prisma.movie.findMany({ where: { slug: { in: page.items.map((i) => i.slug) } }, select: MOVIE_REF }),
    ]);
    const linkOf = new Map(links.map((l) => [l.cmsMovieId, l]));
    const bySlug = new Map(sameSlug.map((m) => [m.slug, m]));
    return {
      ...page,
      items: page.items.map((item) => {
        const link = linkOf.get(item.id) ?? null;
        return { ...item, link, suggestion: link ? null : bySlug.get(item.slug) ?? null };
      }),
    };
  }

  async link(input: LinkInput, adminId?: string) {
    const cmsMovie = await fromCms(this.cms.getMovie(input.cmsMovieId));
    if (!cmsMovie) throw new NotFoundException('Không tìm thấy phim này trong CMS');
    if (await this.prisma.exclusiveMovie.count({ where: { cmsMovieId: cmsMovie.id } })) throw this.alreadyLinked();

    let movieId = input.movieId;
    if (movieId) await this.requireCatalogMovie(movieId);
    else movieId = await this.createMovie(cmsMovie, !!input.createAnyway);

    const link = await this.write(() =>
      this.prisma.exclusiveMovie.create({ data: { cmsMovieId: cmsMovie.id, movieId, linkedBy: adminId }, select: LINK }),
    );
    await this.cache.clear();
    return link;
  }

  async update(id: string, change: { isActive?: boolean; movieId?: string }) {
    if (change.movieId) await this.requireCatalogMovie(change.movieId);
    const link = await this.write(() =>
      this.prisma.exclusiveMovie.update({ where: { id }, data: { isActive: change.isActive, movieId: change.movieId }, select: LINK }),
    );
    await this.cache.clear();
    return link;
  }

  /** The catalog movie stays; one that only the CMS had is hidden until it is linked again. */
  async remove(id: string): Promise<void> {
    await this.write(() => this.prisma.exclusiveMovie.delete({ where: { id } }));
    await this.cache.clear();
  }

  private async requireCatalogMovie(id: string) {
    if (!(await this.prisma.movie.count({ where: { id, slug: { not: null } } }))) throw new BadRequestException('Phim được chọn không có trong danh mục');
  }

  private async createMovie(movie: CmsMovie, createAnyway: boolean): Promise<string> {
    const matches = await this.prisma.movie.findMany({
      where: { slug: { not: null }, OR: [{ slug: movie.slug }, ...(movie.tmdbId ? [{ externalId: movie.tmdbId }] : [])] },
      select: MOVIE_REF,
      take: 10,
    });
    const slugTaken = matches.some((m) => m.slug === movie.slug);
    // The same TMDB id may be another season of the series; the same slug is the same page.
    if (slugTaken || (matches.length && !createAnyway)) {
      throw new ConflictException({ success: false, code: 'MOVIE_EXISTS', message: 'Danh mục đã có phim này', movies: matches, canCreateAnyway: !slugTaken });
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
      releaseDate: movie.releaseDate ? new Date(movie.releaseDate) : movie.year ? new Date(Date.UTC(movie.year, 0, 1)) : undefined,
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
      const text = [movie.name, movie.originName, movie.genres.map((g) => g.name).join(', '), movie.overview].filter(Boolean).join('\n').slice(0, 8000);
      await this.qdrant.upsertPoints([{ id, vector: await this.gemini.embedText(text) }]);
    } catch (error) {
      this.logger.warn(`No embedding for movie ${id}: ${(error as Error).name}`);
    }
  }

  private alreadyLinked() {
    return new ConflictException({ success: false, code: 'ALREADY_LINKED', message: 'Phim đã được liên kết' });
  }

  private async write<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error: any) {
      if (error?.code === 'P2002') throw this.alreadyLinked();
      if (error?.code === 'P2025') throw new NotFoundException('Không tìm thấy liên kết');
      throw error;
    }
  }
}
