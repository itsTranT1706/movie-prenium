import {
  Controller,
  Get,
  Query,
  Param,
  HttpException,
  HttpStatus,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { Public } from '@/shared/infrastructure/auth/decorators/public.decorator';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import {
  SearchMoviesUseCase,
  GetMovieStreamsUseCase,
  GetMovieDetailsUseCase,
  FilterMoviesUseCase,
  GetMovieCastUseCase,
  GetActorProfileUseCase,
  GetMovieCollectionUseCase,
  GetMoviesByActorUseCase,
  UnifiedSearchUseCase,
  GetTopMoviesUseCase,
  TopTimeframe,
  MOVIE_NOT_FOUND,
} from '../../application';
import { TMDBMovieProvider } from '../adapters';
import { ActorSyncService } from '../services/actor-sync.service';
import { MovieSyncCronService } from '../services/movie-sync.cron';
import { BilingualCacheService } from '../services/bilingual-cache.service';
import { MovieCacheService } from '../services/movie-cache.service';
import { GeminiEmbeddingService } from '../services/gemini-embedding.service';
import { PrismaService } from '@/shared/infrastructure/prisma/prisma.service';
import { QdrantService } from '../services/qdrant.service';
import { sanitizeLogoPath } from '@/shared/infrastructure/cdn/cdn.util';
import { Throttle } from '@nestjs/throttler';
import { Roles } from '@/shared/infrastructure/auth/guards';

const MAX_IMAGES_PER_MOVIE = 8;

/** Parses a query value as an integer inside [min, max]; falls back to `fallback` when not numeric. */
function clampInt(value: unknown, fallback: number, max: number, min = 1): number {
  const n = Math.trunc(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(n, min), max);
}

/**
 * Movie Controller
 *
 * Refactored to use KKPhim as the sole provider for lists and metadata.
 * Removed OPhim and multi-source aggregation dependencies.
 */
@Public()
@Controller('movies')
export class MovieController {
  constructor(
    private readonly searchMoviesUseCase: SearchMoviesUseCase,
    private readonly getMovieStreamsUseCase: GetMovieStreamsUseCase,
    private readonly getMovieDetailsUseCase: GetMovieDetailsUseCase,
    private readonly filterMoviesUseCase: FilterMoviesUseCase,
    private readonly getMovieCastUseCase: GetMovieCastUseCase,
    private readonly getMovieCollectionUseCase: GetMovieCollectionUseCase,
    private readonly getActorProfileUseCase: GetActorProfileUseCase,
    private readonly getMoviesByActorUseCase: GetMoviesByActorUseCase,
    private readonly unifiedSearchUseCase: UnifiedSearchUseCase,
    private readonly getTopMoviesUseCase: GetTopMoviesUseCase,
    private readonly tmdbProvider: TMDBMovieProvider,
    private readonly actorSyncService: ActorSyncService,
    private readonly movieSyncCronService: MovieSyncCronService,
    private readonly prisma: PrismaService,
    private readonly bilingualCacheService: BilingualCacheService,
    private readonly movieCache: MovieCacheService,
    private readonly geminiEmbedding: GeminiEmbeddingService,
    private readonly qdrant: QdrantService,
  ) {}

  private readonly logger = new Logger(MovieController.name);

  @Get('sync/force')
  @Roles('ADMIN')
  async forceSyncMovies() {
    try {
      const result = await this.movieSyncCronService.syncLatestMovies();
      return {
        success: true,
        message: 'Sync triggered successfully!',
        data: result,
      };
    } catch (error) {
      throw new HttpException(
        `Sync failed: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('sync/logs')
  @Roles('ADMIN')
  async getSyncLogs() {
    try {
      const logs = await this.movieSyncCronService.getLogs();
      return {
        success: true,
        data: logs,
      };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch logs: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('top')
  async getTopMovies(
    @Query('timeframe') timeframe: TopTimeframe = 'daily',
    @Query('limit') limit: number = 10,
  ) {
    try {
      const parsedLimit = clampInt(limit, 10, 50);
      const movies = await this.getTopMoviesUseCase.execute(
        timeframe,
        parsedLimit,
      );
      return {
        success: true,
        data: {
          items: movies.map((m) => this.toMovieCardResponse(m)),
          timeframe,
        },
      };
    } catch (error) {
      throw new HttpException(
        error.message || 'Failed to fetch top movies',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('search/local')
  async searchLocalMovies(
    @Query('q') query: string,
    @Query('limit') limit?: number,
  ) {
    if (!query) {
      return { success: true, data: { items: [], total: 0 } };
    }

    const cacheKey = this.movieCache.buildKey('search-local', query, limit || 10);
    const cached = await this.movieCache.get<any>(cacheKey);
    if (cached) return cached;

    const limitNum = clampInt(limit, 10, 50);

    // Use pg_trgm similarity for fuzzy matching (requires GIN index on title)
    const movies = await this.prisma.$queryRaw<any[]>`
      SELECT id, title, "originalTitle", slug, "posterUrl", "backdropUrl",
             rating, "mediaType", genres, "releaseDate", status
      FROM public.movies
      WHERE title ILIKE ${'%' + query + '%'}
         OR "originalTitle" ILIKE ${'%' + query + '%'}
         OR slug ILIKE ${'%' + query + '%'}
      ORDER BY
        CASE WHEN title ILIKE ${query + '%'} THEN 0
             WHEN "originalTitle" ILIKE ${query + '%'} THEN 1
             ELSE 2 END,
        "createdAt" DESC
      LIMIT ${limitNum}
    `;

    const result = {
      success: true,
      data: {
        items: movies.map((m) => this.toMovieCardResponse(m)),
        total: movies.length,
      },
    };

    await this.movieCache.set(cacheKey, result, 60000); // 1 min cache
    return result;
  }

  @Get('search')
  async searchMovies(
    @Query('q') query: string,
    @Query('page') page = 1,
    @Query('limit') limit?: number,
  ) {
    const result = await this.searchMoviesUseCase.execute({
      query,
      page: Number(page),
    });

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    let items = result.value.items;
    if (limit) {
      items = items.slice(0, Number(limit));
    }

    return {
      success: true,
      data: {
        items: items.map((movie) => this.toMovieCardResponse(movie)),
        total: result.value.total,
      },
    };
  }

  @Get('search/unified')
  async searchUnified(@Query('q') query: string) {
    const result = await this.unifiedSearchUseCase.execute({ query });
    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      success: true,
      data: {
        ...result.value,
        movies: result.value.movies.map((movie) =>
          this.toMovieCardResponse(movie),
        ),
      },
    };
  }

  @Get('search/actors')
  async searchActors(
    @Query('q') query: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    try {
      const pageNum = clampInt(page, 1, 100000);
      const limitNum = clampInt(limit, 20, 100);
      const offset = (pageNum - 1) * limitNum;
      let actors: any[];
      let total: number;

      if (query) {
        [actors, total] = await Promise.all([
          this.prisma.$queryRaw<any[]>`
            SELECT * FROM public.actors
            WHERE unaccent(name) % unaccent(${query})
               OR EXISTS (SELECT 1 FROM unnest("alternativeNames") AS alt WHERE unaccent(alt) % unaccent(${query}))
            ORDER BY
              CASE WHEN unaccent(name) % unaccent(${query}) THEN 0 ELSE 1 END,
              similarity(unaccent(name), unaccent(${query})) DESC,
              name ASC
            LIMIT ${limitNum} OFFSET ${offset}
          `,
          (async () => {
            const [r] = await this.prisma.$queryRaw<{ count: bigint }[]>`
              SELECT COUNT(*)::bigint AS count FROM public.actors
              WHERE unaccent(name) % unaccent(${query})
                 OR EXISTS (SELECT 1 FROM unnest("alternativeNames") AS alt WHERE unaccent(alt) % unaccent(${query}))
            `;
            return Number(r?.count ?? 0);
          })(),
        ]);
      } else {
        [actors, total] = await Promise.all([
          this.prisma.actor.findMany({
            orderBy: { name: 'asc' },
            skip: offset,
            take: limitNum,
          }),
          this.prisma.actor.count(),
        ]);
      }

      return {
        success: true,
        data: {
          items: actors,
          total,
        },
      };
    } catch (error) {
      throw new HttpException(
        `Failed to search actors: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('search/companies')
  async searchCompanies(
    @Query('q') query: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    try {
      const pageNum = clampInt(page, 1, 100000);
      const limitNum = clampInt(limit, 20, 100);
      const offset = (pageNum - 1) * limitNum;
      const where = query
        ? { name: { contains: query, mode: 'insensitive' as const } }
        : {};

      const [companies, total] = await Promise.all([
        this.prisma.productionCompany.findMany({
          where,
          orderBy: { name: 'asc' },
          skip: offset,
          take: limitNum,
        }),
        this.prisma.productionCompany.count({ where }),
      ]);

      return {
        success: true,
        data: {
          items: companies,
          total,
        },
      };
    } catch (error) {
      throw new HttpException(
        `Failed to search production companies: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('filter')
  async filterMovies(
    @Query('search') search?: string,
    @Query('genres') genres?: string,
    @Query('countries') countries?: string,
    @Query('yearFrom') yearFrom?: string,
    @Query('yearTo') yearTo?: string,
    @Query('year') year?: string,
    @Query('languages') languages?: string,
    @Query('type') type?: string,
    @Query('page') page = 1,
    @Query('limit') limit = 18,
  ) {
    limit = clampInt(limit, 18, 60);
    const cacheKey = this.movieCache.buildKey(
      'filter',
      search || '',
      genres || '',
      countries || '',
      yearFrom || '',
      yearTo || '',
      year || '',
      languages || '',
      type || '',
      page,
      limit,
    );

    const cached = await this.movieCache.get<{
      movies: any[];
      total: number;
      page: number;
      totalPages: number;
    }>(cacheKey);
    if (cached)
      return {
        success: true,
        data: cached.movies,
        pagination: {
          total: cached.total,
          page: cached.page,
          totalPages: cached.totalPages,
          limit,
        },
      };

    const effectiveYearFrom = year || yearFrom;
    const filters = {
      search: search || undefined,
      genres: genres ? genres.split(',').filter(Boolean) : undefined,
      countries: countries ? countries.split(',').filter(Boolean) : undefined,
      yearFrom: effectiveYearFrom ? parseInt(effectiveYearFrom) : undefined,
      yearTo: yearTo ? parseInt(yearTo) : year ? parseInt(year) : undefined,
      languages: languages ? languages.split(',').filter(Boolean) : undefined,
      type: type || undefined,
      page: Number(page),
      limit: Number(limit),
    };

    const result = await this.filterMoviesUseCase.execute(filters);

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const { movies, total, page: currentPage, totalPages } = result.value;
    const responseMovies = movies.map((movie) =>
      this.toMovieCardResponse(movie),
    );

    await this.movieCache.set(cacheKey, {
      movies: responseMovies,
      total,
      page: currentPage,
      totalPages,
    });

    return {
      success: true,
      data: responseMovies,
      pagination: {
        total,
        page: currentPage,
        totalPages,
        limit: Number(limit),
      },
    };
  }

  @Get('search/semantic')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async searchSemantic(
    @Query('q') query: string,
    @Query('limit') limit = 10,
  ) {
    if (!query) {
      return { success: true, data: { items: [], total: 0 } };
    }

    const limitNum = Math.min(Math.max(Number(limit) || 10, 1), 50);

    try {
      const embedding = await this.geminiEmbedding.embedText(query);
      const results = await this.qdrant.search(embedding, limitNum);

      if (results.length === 0) {
        return { success: true, data: { items: [], total: 0 } };
      }

      const ids = results.map((r) => r.id);
      const movies = await this.prisma.movie.findMany({
        where: { id: { in: ids } },
      });

      const movieMap = new Map(movies.map((m) => [m.id, m]));
      const items = results
        .map((r) => {
          const movie = movieMap.get(r.id);
          if (!movie) return null;
          return { ...this.toMovieCardResponse(movie), similarity: r.score };
        })
        .filter(Boolean);

      return { success: true, data: { items, total: items.length } };
    } catch (error) {
      this.logger.error(`Semantic search failed: ${error.message}`);
      throw new HttpException(
        `Semantic search failed: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('similar/:id')
  async getSimilarMovies(
    @Param('id') id: string,
    @Query('limit') limit = 10,
  ) {
    const limitNum = Math.min(Math.max(Number(limit) || 10, 1), 50);

    try {
      const vector = await this.qdrant.getVector(id);
      if (!vector) {
        return { success: true, data: { items: [], total: 0 } };
      }

      const results = await this.qdrant.search(vector, limitNum + 1);
      const filtered = results.filter((r) => r.id !== id).slice(0, limitNum);

      if (filtered.length === 0) {
        return { success: true, data: { items: [], total: 0 } };
      }

      const ids = filtered.map((r) => r.id);
      const movies = await this.prisma.movie.findMany({
        where: { id: { in: ids } },
      });

      const movieMap = new Map(movies.map((m) => [m.id, m]));
      const items = filtered
        .map((r) => {
          const movie = movieMap.get(r.id);
          if (!movie) return null;
          return { ...this.toMovieCardResponse(movie), similarity: r.score };
        })
        .filter(Boolean);

      return { success: true, data: { items, total: items.length } };
    } catch (error) {
      this.logger.error(`Similar movies search failed: ${error.message}`);
      throw new HttpException(
        error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('type/:type')
  async getMoviesByType(@Param('type') type: string, @Query('page') page = 1) {
    const cacheKey = this.movieCache.buildKey('type', type, page);
    const cached = await this.movieCache.get<any[]>(cacheKey);
    if (cached)
      return {
        success: true,
        data: cached,
        pagination: { total: cached.length, page, totalPages: 1, limit: 24 },
      };

    try {
      const { movies, totalPages, page: currentPage } = await this.listFromDatabase({ type }, Number(page));

      const response = movies.map((movie) => this.toMovieCardResponse(movie));
      await this.movieCache.set(cacheKey, response);

      return {
        success: true,
        data: response,
        pagination: {
          total: movies.length,
          page: currentPage,
          totalPages,
          limit: 24,
        },
      };
    } catch (error) {
      throw new HttpException(
        'Failed to fetch movies by type',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('genre/:genre')
  async getMoviesByGenre(
    @Param('genre') genre: string,
    @Query('page') page = 1,
  ) {
    const cacheKey = this.movieCache.buildKey('genre', genre, page);
    const cached = await this.movieCache.get<any[]>(cacheKey);
    if (cached)
      return {
        success: true,
        data: cached,
        pagination: { total: cached.length, page, totalPages: 1, limit: 24 },
      };

    try {
      const { movies, totalPages, page: currentPage } = await this.listFromDatabase({ genres: [genre] }, Number(page));

      const response = movies.map((movie) => this.toMovieCardResponse(movie));
      await this.movieCache.set(cacheKey, response);

      return {
        success: true,
        data: response,
        pagination: {
          total: movies.length,
          page: currentPage,
          totalPages,
          limit: 24,
        },
      };
    } catch (error) {
      throw new HttpException(
        'Failed to fetch movies by genre',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('country/:country')
  async getMoviesByCountry(
    @Param('country') country: string,
    @Query('page') page = 1,
  ) {
    const cacheKey = this.movieCache.buildKey('country', country, page);
    const cached = await this.movieCache.get<any[]>(cacheKey);
    if (cached)
      return {
        success: true,
        data: cached,
        pagination: { total: cached.length, page, totalPages: 1, limit: 24 },
      };

    try {
      const { movies, totalPages, page: currentPage } = await this.listFromDatabase({ countries: [country] }, Number(page));

      const response = movies.map((movie) => this.toMovieCardResponse(movie));
      await this.movieCache.set(cacheKey, response);

      return {
        success: true,
        data: response,
        pagination: {
          total: movies.length,
          page: currentPage,
          totalPages,
          limit: 24,
        },
      };
    } catch (error) {
      throw new HttpException(
        'Failed to fetch movies by country',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /** 404 for a movie the sync cron has not stored yet; `code` lets the clients show "not released yet". */
  private notReleased() {
    return new HttpException(
      { success: false, code: 'MOVIE_NOT_RELEASED', message: 'Movie not found: not released or not synced yet' },
      HttpStatus.NOT_FOUND,
    );
  }

  /** One page of the stored catalog, 24 per page, newest update first. */
  private async listFromDatabase(filters: { type?: string; genres?: string[]; countries?: string[] }, page: number) {
    const result = await this.filterMoviesUseCase.execute({ ...filters, page, limit: 24 });
    if (result.isFailure) throw result.error;
    return result.value;
  }

  private parseIdentifier(identifier: string): {
    slug: string;
    tmdbId?: string;
  } {
    if (identifier.includes('.tmdb.')) {
      const slug = identifier.split('.tmdb.')[0];
      return { slug };
    }
    return { slug: identifier };
  }

  @Get(':id/streams')
  async getMovieStreams(@Param('id') id: string) {
    const { slug, tmdbId } = this.parseIdentifier(id);
    const lookupId = tmdbId || slug;
    const result = await this.getMovieStreamsUseCase.execute(lookupId);

    if (result.isFailure) {
      throw new HttpException('Streaming not available', HttpStatus.NOT_FOUND);
    }

    return {
      success: true,
      data: result.value.map((source) => ({
        provider: source.provider,
        serverName: source.serverName,
        quality: source.quality,
        language: source.language,
        episodes: source.episodes.map((ep) => ({
          episodeNumber: ep.episodeNumber,
          title: ep.title,
          slug: ep.slug,
          streamUrl: ep.streamUrl,
          embedUrl: ep.embedUrl,
        })),
      })),
    };
  }

  @Get(':id')
  async getMovieDetails(
    @Param('id') id: string,
    @Query('preview') preview?: string,
  ) {
    const isPreview = preview === 'true';
    const { slug } = this.parseIdentifier(id);

    const cacheKey = this.movieCache.buildKey('detail', slug, isPreview ? 'preview' : 'full');
    const cachedResult = await this.movieCache.get<any>(cacheKey);
    if (cachedResult) {
      return cachedResult;
    }

    const result = await this.getMovieDetailsUseCase.execute(slug, { preview: isPreview });

    if (result.isFailure) {
      const errorMessage = result.error.message || 'Movie not found';
      if (errorMessage.includes('Too many requests')) {
        throw new HttpException(
          'Too many requests. Please try again later.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      if (errorMessage === MOVIE_NOT_FOUND) throw this.notReleased();
      throw new HttpException(errorMessage, HttpStatus.INTERNAL_SERVER_ERROR);
    }

    if (!result.value) throw this.notReleased();

    const { movie, sources } = result.value;

    if (isPreview) {
      const previewResponse = {
        success: true,
        data: this.toPreviewResponse(movie),
      };
      await this.movieCache.set(cacheKey, previewResponse, 3600000); // 1 hour cache
      return previewResponse;
    }

    const fullResponse = {
      success: true,
      data: {
        ...this.toResponse(movie),
        sources: sources.map((source) => ({
          provider: source.provider,
          serverName: source.serverName,
          quality: source.quality,
          language: source.language,
          episodes: source.episodes.map((ep) => ({
            episodeNumber: ep.episodeNumber,
            title: ep.title,
            slug: ep.slug,
            streamUrl: ep.streamUrl,
            embedUrl: ep.embedUrl,
          })),
        })),
      },
    };

    await this.movieCache.set(cacheKey, fullResponse, 3600000); // 1 hour cache
    return fullResponse;
  }

  @Get(':id/collection')
  async getMovieCollection(
    @Param('id') id: string,
    @Query('mediaType') mediaType?: 'movie' | 'tv',
  ) {
    const { tmdbId } = this.parseIdentifier(id);
    if (!tmdbId) {
      throw new HttpException(
        'TMDB ID required for collection',
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.getMovieCollectionUseCase.execute(
      tmdbId,
      mediaType,
    );

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    if (!result.value) {
      return { success: true, data: null };
    }

    return {
      success: true,
      data: {
        ...result.value,
        parts: result.value.parts.map((movie) =>
          this.toMovieCardResponse(movie),
        ),
      },
    };
  }

  @Get('actors/list')
  async getActors(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('search') search = '',
  ) {
    try {
      const pageNum = clampInt(page, 1, 100000);
      const limitNum = clampInt(limit, 20, 100);
      const offset = (pageNum - 1) * limitNum;

      let actors: any[];
      let total: number;

      if (search) {
        const [rawActors, rawTotal] = await Promise.all([
          this.prisma.$queryRaw<any[]>`
            SELECT * FROM public.actors
            WHERE unaccent(name) % unaccent(${search})
               OR EXISTS (SELECT 1 FROM unnest("alternativeNames") AS alt WHERE unaccent(alt) % unaccent(${search}))
            ORDER BY
              CASE WHEN unaccent(name) % unaccent(${search}) THEN 0 ELSE 1 END,
              similarity(unaccent(name), unaccent(${search})) DESC,
              name ASC
            LIMIT ${limitNum} OFFSET ${offset}
          `,
          this.prisma.$queryRaw<{ count: bigint }[]>`
            SELECT COUNT(*)::bigint AS count FROM public.actors
            WHERE unaccent(name) % unaccent(${search})
               OR EXISTS (SELECT 1 FROM unnest("alternativeNames") AS alt WHERE unaccent(alt) % unaccent(${search}))
          `,
        ]);
        actors = rawActors;
        total = Number(rawTotal[0]?.count ?? 0);
      } else {
        const [rawActors, rawTotal] = await Promise.all([
          this.prisma.actor.findMany({
            orderBy: { name: 'asc' },
            skip: offset,
            take: limitNum,
          }),
          this.prisma.actor.count(),
        ]);
        actors = rawActors;
        total = rawTotal;
      }

      return {
        success: true,
        data: actors,
        pagination: {
          total,
          page: pageNum,
          totalPages: Math.ceil(total / limitNum),
          limit: limitNum,
        },
      };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch actors: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get(':id/cast')
  async getMovieCast(@Param('id') id: string) {
    const { slug, tmdbId } = this.parseIdentifier(id);
    const lookupId = slug !== id ? slug : (tmdbId ?? slug);

    // Cast is stable; without a cache every page view cost a TMDB call (plus actor writes).
    const cacheKey = this.movieCache.buildKey('cast', lookupId);
    const cached = await this.movieCache.get<any>(cacheKey);
    if (cached) return cached;

    const result = await this.getMovieCastUseCase.execute(lookupId);

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const response = { success: true, data: result.value };
    // Do not pin an empty/degraded answer (e.g. TMDB hiccup) for hours.
    if (Array.isArray(result.value) && result.value.length > 0) {
      await this.movieCache.set(cacheKey, response, 6 * 3600_000); // 6 hours
    }
    return response;
  }

  @Get('actor/:actorId')
  async getMoviesByActor(@Param('actorId') actorId: string) {
    const result = await this.getMoviesByActorUseCase.execute(actorId);

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return {
      success: true,
      data: result.value.map((movie) => this.toMovieCardResponse(movie)),
    };
  }

  @Get('actor/:actorId/debug')
  @Roles('ADMIN')
  async debugActorMovies(@Param('actorId') actorId: string) {
    try {
      const [tmdbCredits, dbActor] = await Promise.all([
        this.tmdbProvider.getMoviesByActor(actorId),
        this.prisma.actor.findUnique({
          where: { externalId: actorId },
          include: { movies: true },
        }),
      ]);

      return {
        success: true,
        data: {
          tmdbMovieCount: tmdbCredits?.length || 0,
          tmdbMovies: tmdbCredits?.map((m: any) => ({
            externalId: m.externalId,
            title: m.title,
            originalTitle: m.originalTitle,
            mediaType: m.mediaType,
          })) || [],
          dbActorExists: !!dbActor,
          dbActorName: dbActor?.name || null,
          dbLinkedMoviesCount: dbActor?.movies?.length || 0,
          dbLinkedMovies: dbActor?.movies?.map((m: any) => ({
            externalId: m.externalId,
            title: m.title,
            originalTitle: m.originalTitle,
            provider: m.provider,
          })) || [],
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  @Get('actor/:actorId/sync')
  @Roles('ADMIN')
  async triggerActorSync(@Param('actorId') actorId: string) {
    const result = await this.actorSyncService.syncActorMovies(actorId);
    const profile = await this.getActorProfileUseCase.execute(actorId);
    return {
      success: true,
      data: {
        syncResult: result,
        actorProfile: profile.isSuccess ? {
          name: profile.value.name,
          movieCount: profile.value.movies.length,
          movies: profile.value.movies.map((m: any) => ({
            externalId: m.externalId,
            title: m.title,
            originalTitle: m.originalTitle,
            provider: m.provider,
          })),
        } : null,
      },
    };
  }

  @Get('actor/:actorId/profile')
  async getActorProfile(@Param('actorId') actorId: string) {
    const result = await this.getActorProfileUseCase.execute(actorId);

    if (result.isFailure) {
      throw new HttpException(
        result.error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const profile = result.value;

    return {
      success: true,
      data: {
        ...profile,
        movies: profile.movies.map((movie) => this.toMovieCardResponse(movie)),
      },
    };
  }

  @Get('production-companies/list')
  async getProductionCompanies(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('search') search = '',
  ) {
    try {
      const pageNum = clampInt(page, 1, 100000);
      const limitNum = clampInt(limit, 20, 100);
      const offset = (pageNum - 1) * limitNum;

      const where = search
        ? { name: { contains: search, mode: 'insensitive' as const } }
        : {};

      const [companies, total] = await Promise.all([
        this.prisma.productionCompany.findMany({
          where,
          orderBy: { name: 'asc' },
          skip: offset,
          take: limitNum,
        }),
        this.prisma.productionCompany.count({ where }),
      ]);

      return {
        success: true,
        data: companies.map((c) => ({
          ...c,
        })),
        pagination: {
          total,
          page: pageNum,
          totalPages: Math.ceil(total / limitNum),
          limit: limitNum,
        },
      };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch production companies: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('production-company/:companyId')
  async getMoviesByProductionCompany(@Param('companyId') companyId: string) {
    try {
      const company = await this.prisma.productionCompany.findFirst({
        where: {
          OR: [{ id: companyId }, { externalId: companyId }],
        },
        include: {
          movies: {
            orderBy: { releaseDate: 'desc' },
          },
        },
      });

      if (!company) {
        throw new HttpException(
          'Production company not found',
          HttpStatus.NOT_FOUND,
        );
      }

      return {
        success: true,
        data: {
          ...company,
          movies: company.movies.map((movie) =>
            this.toMovieCardResponse(movie),
          ),
        },
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException(
        `Failed to fetch production company details: ${error.message}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  private toPreviewResponse(movie: any) {
    return {
      id: movie.id,
      slug: movie.slug,
      logoUrl: sanitizeLogoPath(movie.logoUrl),
      trailerUrl: movie.trailerUrl,
      isBilingual: movie.slug
        ? this.bilingualCacheService.isBilingual(movie.slug)
        : false,
    };
  }

  private toMovieCardResponse(movie: any) {
    const releaseDateObj =
      movie.releaseDate instanceof Date
        ? movie.releaseDate
        : movie.releaseDate
          ? new Date(movie.releaseDate)
          : null;

    return {
      id: movie.id,
      externalId: movie.externalId,
      slug: movie.slug,
      title: movie.title,
      originalTitle: movie.originalTitle,
      mediaType: movie.mediaType,
      posterUrl: movie.posterUrl,
      backdropUrl: movie.backdropUrl,
      logoUrl: sanitizeLogoPath(movie.logoUrl),
      rating: movie.rating,
      year: releaseDateObj ? releaseDateObj.getFullYear() : undefined,
      releaseDate: releaseDateObj
        ? releaseDateObj.getFullYear().toString()
        : undefined,
      quality: movie.quality || '',
      lang: movie.lang || '',
      episodeCurrent: movie.episodeCurrent || '',
      duration: movie.duration,
      genres: movie.genres || [],
      viewCount: movie.viewCount || 0,
      isBilingual: movie.slug
        ? this.bilingualCacheService.isBilingual(movie.slug)
        : false,
    };
  }

  private toResponse(movie: any) {
    const releaseDateObj =
      movie.releaseDate instanceof Date
        ? movie.releaseDate
        : movie.releaseDate
          ? new Date(movie.releaseDate)
          : null;

    return {
      id: movie.id,
      externalId: movie.externalId,
      slug: movie.slug,
      title: movie.title,
      originalTitle: movie.originalTitle,
      mediaType: movie.mediaType,
      description: movie.description,
      posterUrl: movie.posterUrl,
      backdropUrl: movie.backdropUrl,
      logoUrl: sanitizeLogoPath(movie.logoUrl),
      // TMDB can attach dozens of images; the web gallery only shows 5 and picks random ones.
      backdrops: (movie.backdrops || []).slice(0, MAX_IMAGES_PER_MOVIE),
      posters: (movie.posters || []).slice(0, MAX_IMAGES_PER_MOVIE),
      trailerUrl: movie.trailerUrl,
      releaseDate: releaseDateObj
        ? releaseDateObj.getFullYear().toString()
        : undefined,
      year: releaseDateObj ? releaseDateObj.getFullYear() : undefined,
      duration: movie.duration,
      rating: movie.rating,
      genres: movie.genres,
      cast: movie.cast,
      director: movie.director,
      country: movie.country,
      quality: movie.quality || '',
      lang: movie.lang || '',
      episodeCurrent: movie.episodeCurrent || '',
      provider: movie.provider,
      isBilingual: movie.slug
        ? this.bilingualCacheService.isBilingual(movie.slug)
        : false,
    };
  }
}
