import { Controller, Get, Inject, Param, Query, UseGuards } from '@nestjs/common';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { GetTopMoviesUseCase, ExclusiveQuery, FilterQuery, PageQuery, TopQuery } from '../../application';
import { CatalogQuery, MOVIE_CATALOG_READER, MovieCatalogReaderPort } from '../../domain';
import { MovieCacheService } from '../adapters/movie-cache.service';
import { MoviePresenter } from './movie.presenter';

const LIST_SIZE = 24;

/** Lists of the catalog. Registered before MovieController, whose `:id` would otherwise take these paths. */
@UseGuards(TierGuard)
@Controller('movies')
export class MovieListController {
  constructor(
    @Inject(MOVIE_CATALOG_READER) private readonly catalog: MovieCatalogReaderPort,
    private readonly topMovies: GetTopMoviesUseCase,
    private readonly cache: MovieCacheService,
    private readonly present: MoviePresenter,
  ) {}

  @Get('top')
  async top(@Query() { timeframe, limit }: TopQuery) {
    const movies = await this.topMovies.execute(timeframe, limit);
    return { success: true, data: { items: movies.map(this.present.card), timeframe } };
  }

  @Get('exclusive')
  async exclusive(@Query() { page, limit }: ExclusiveQuery) {
    const { items, ...rest } = await this.catalog.listExclusive(page, limit);
    return {
      success: true,
      data: items.map(this.present.card),
      pagination: { total: rest.total, page: rest.page, totalPages: rest.totalPages, limit },
    };
  }

  @Get('filter')
  filter(@Query() { search, year, yearFrom, yearTo, ...rest }: FilterQuery) {
    return this.list({ ...rest, text: search || undefined, yearFrom: year ?? yearFrom, yearTo: yearTo ?? year });
  }

  @Get('type/:type')
  byType(@Param('type') type: string, @Query() { page }: PageQuery) {
    return this.list({ type, page, limit: LIST_SIZE });
  }

  @Get('genre/:genre')
  byGenre(@Param('genre') genre: string, @Query() { page }: PageQuery) {
    return this.list({ genres: [genre], page, limit: LIST_SIZE });
  }

  @Get('country/:country')
  byCountry(@Param('country') country: string, @Query() { page }: PageQuery) {
    return this.list({ countries: [country], page, limit: LIST_SIZE });
  }

  private list(query: CatalogQuery) {
    return this.cache.remember(this.cache.buildKey('list', JSON.stringify(query)), async () => {
      const { items, total, page, totalPages } = await this.catalog.list(query);
      return {
        success: true,
        data: items.map(this.present.card),
        pagination: { total, page, totalPages, limit: query.limit },
      };
    });
  }
}
