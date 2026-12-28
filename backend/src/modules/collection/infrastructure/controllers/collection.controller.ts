import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { TierGuard } from '@/shared/infrastructure/auth/guards';
import { CollectionsQuery, GetCollectionsUseCase, GetCollectionUseCase } from '../../application';
import type { CollectionWithMovies } from '../../domain';

/** `collectionMovies` says the same as `movies` in the shape the API had first. */
const toView = (collection: CollectionWithMovies) => ({
  ...collection,
  collectionMovies: collection.movies.map(({ order, ...movie }) => ({ movieId: movie.id, order, movie })),
});

@UseGuards(TierGuard)
@Controller('collections')
export class CollectionController {
  constructor(
    private readonly getCollections: GetCollectionsUseCase,
    private readonly getCollection: GetCollectionUseCase,
  ) {}

  @Get()
  async list(@Query() { page, limit }: CollectionsQuery) {
    return { success: true, ...(await this.getCollections.execute(page, limit)) };
  }

  @Get('movie/:movieId')
  async ofMovie(@Param('movieId') movieId: string) {
    const collection = await this.getCollection.byMovie(movieId);
    return { success: true, data: collection && toView(collection) };
  }

  @Get(':slug')
  async bySlug(@Param('slug') slug: string) {
    const data = await this.getCollection.bySlug(slug);
    return data ? { success: true, data: toView(data) } : { success: false, error: 'Collection not found' };
  }
}
