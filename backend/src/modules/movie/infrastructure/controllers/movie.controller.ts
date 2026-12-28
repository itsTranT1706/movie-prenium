import {
  BadRequestException,
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AppError } from '@/shared/domain';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { GetMovieCollectionUseCase, GetMovieDetailsUseCase, CollectionQuery, PreviewQuery } from '../../application';
import { MOVIE_CATALOG_READER, MovieCatalogReaderPort } from '../../domain';
import { MovieCacheService } from '../adapters/movie-cache.service';
import { parseIdentifier } from './movie-identifier';
import { MoviePresenter } from './movie.presenter';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

/** One movie. */
@UseGuards(TierGuard)
@Controller('movies')
export class MovieController {
  constructor(
    @Inject(MOVIE_CATALOG_READER) private readonly catalog: MovieCatalogReaderPort,
    private readonly details: GetMovieDetailsUseCase,
    private readonly collections: GetMovieCollectionUseCase,
    private readonly cache: MovieCacheService,
    private readonly present: MoviePresenter,
  ) {}

  @Get(':id')
  async getMovie(@Param('id') id: string, @Query() { preview }: PreviewQuery) {
    const { slug } = parseIdentifier(id);
    if (preview) {
      return this.cache.remember(
        this.cache.buildKey('detail', slug, 'preview'),
        async () => ({ success: true, data: this.present.preview(await this.stored(slug)) }),
        HOUR_MS,
      );
    }
    return this.cache.remember(
      this.cache.buildKey('detail', slug, 'full'),
      async () => {
        const movie = await this.stored(slug);
        return { success: true, data: this.present.detail(movie, await this.details.sources(slug)) };
      },
      // No sources may mean the provider was down for a moment: ask again soon.
      (answer) => (answer.data.sources.length ? HOUR_MS : MINUTE_MS),
    );
  }

  @Get(':id/streams')
  async getStreams(@Param('id') id: string) {
    const { slug } = parseIdentifier(id);
    const sources = await this.details.sources(slug);
    if (!sources.length) throw new NotFoundException('Streaming not available');
    return { success: true, data: this.present.sources(sources) };
  }

  @Get(':id/cast')
  async getCast(@Param('id') id: string) {
    const { slug } = parseIdentifier(id);
    return this.cache.remember(
      this.cache.buildKey('cast', slug),
      async () => ({
        success: true,
        data: (await this.catalog.getCast(slug)).map(({ actorName: _, ...member }) => member),
      }),
      // An empty cast may be filled by the next sync; do not hold on to it for hours.
      (answer) => (answer.data.length ? 6 * HOUR_MS : 0),
    );
  }

  @Get(':id/collection')
  async getCollection(@Param('id') id: string, @Query() { mediaType }: CollectionQuery) {
    const { slug, tmdbId = /^\d+$/.test(slug) ? slug : undefined } = parseIdentifier(id);
    if (!tmdbId) throw new BadRequestException('TMDB ID required for collection');
    const collection = await this.collections.execute(tmdbId, mediaType);
    return {
      success: true,
      data: collection && { ...collection, parts: collection.parts.map(this.present.card) },
    };
  }

  private async stored(slug: string) {
    const movie = await this.details.movie(slug);
    // The code lets the clients say "not released yet": the sync cron may bring the movie later.
    if (!movie) throw new AppError(404, 'MOVIE_NOT_RELEASED', 'Movie not found: not released or not synced yet');
    return movie;
  }
}
