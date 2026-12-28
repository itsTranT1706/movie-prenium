import { Controller, Get, Inject, Param, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { UserRateLimit } from '@/shared/infrastructure/rate-limit';
import {
  SemanticSearchUseCase,
  UnifiedSearchUseCase,
  LocalSearchQuery,
  SearchQuery,
  SemanticSearchQuery,
  SimilarQuery,
} from '../../application';
import type { Match } from '../../application';
import {
  ACTOR_REPOSITORY,
  IActorRepository,
  IProductionCompanyRepository,
  MOVIE_CATALOG_READER,
  MovieCatalogReaderPort,
  PRODUCTION_COMPANY_REPOSITORY,
} from '../../domain';
import { MovieCacheService } from '../adapters/movie-cache.service';
import { MoviePresenter } from './movie.presenter';

const SEARCH_PAGE = 24;
const NOTHING = { success: true, data: { items: [], total: 0 } };

@UseGuards(TierGuard)
@Controller('movies')
export class MovieSearchController {
  constructor(
    @Inject(MOVIE_CATALOG_READER) private readonly catalog: MovieCatalogReaderPort,
    @Inject(ACTOR_REPOSITORY) private readonly actors: IActorRepository,
    @Inject(PRODUCTION_COMPANY_REPOSITORY) private readonly companies: IProductionCompanyRepository,
    private readonly unified: UnifiedSearchUseCase,
    private readonly semantic: SemanticSearchUseCase,
    private readonly cache: MovieCacheService,
    private readonly present: MoviePresenter,
  ) {}

  /** As-you-type search; `total` counts what is shown. */
  @Get('search/local')
  async searchLocal(@Query() { q, limit }: LocalSearchQuery) {
    if (!q?.trim()) return NOTHING;
    return this.cache.remember(this.cache.buildKey('search-local', q, limit), async () => {
      const { items } = await this.catalog.list({ text: q, page: 1, limit });
      return { success: true, data: { items: items.map(this.present.card), total: items.length } };
    });
  }

  @Get('search')
  async search(@Query() { q, page, limit }: SearchQuery) {
    const { items, total } = await this.catalog.list({ text: q, page, limit: SEARCH_PAGE });
    return { success: true, data: { items: items.slice(0, limit).map(this.present.card), total } };
  }

  @Get('search/unified')
  async searchUnified(@Query() { q }: SearchQuery) {
    if (!q?.trim()) return { success: true, data: { productionCompanies: [], movies: [], actors: [] } };
    const found = await this.unified.execute(q);
    return { success: true, data: { ...found, movies: found.movies.map(this.present.card) } };
  }

  @Get('search/actors')
  async searchActors(@Query() { q, page, limit }: SearchQuery) {
    const offset = (page - 1) * limit;
    const [items, total] = await Promise.all(
      q
        ? [this.actors.search(q, limit, offset), this.actors.count(q)]
        : [this.actors.list(limit, offset), this.actors.countAll()],
    );
    return { success: true, data: { items, total } };
  }

  @Get('search/companies')
  async searchCompanies(@Query() { q = '', page, limit }: SearchQuery) {
    const [items, total] = await Promise.all([
      this.companies.list(q, limit, (page - 1) * limit),
      this.companies.countMatching(q),
    ]);
    return { success: true, data: { items, total } };
  }

  @Get('search/semantic')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @UserRateLimit('search', { limit: 20, windowSec: 60 })
  async searchByDescription(@Query() { q, limit }: SemanticSearchQuery) {
    return q?.trim() ? this.matches(await this.semantic.byDescription(q, limit)) : NOTHING;
  }

  @Get('similar/:id')
  async similar(@Param('id') id: string, @Query() { limit }: SimilarQuery) {
    return this.matches(await this.semantic.similarTo(id, limit));
  }

  private matches(found: Match[]) {
    const items = found.map(({ movie, similarity }) => ({ ...this.present.card(movie), similarity }));
    return { success: true, data: { items, total: items.length } };
  }
}
