import { Controller, Get, Param, Logger, Query, UseGuards } from '@nestjs/common';
import { PrismaCollectionRepository } from '../adapters/prisma-collection.repository';
import { TierGuard } from '@/shared/infrastructure/auth/guards';

@UseGuards(TierGuard)
@Controller('collections')
export class CollectionController {
  private readonly logger = new Logger(CollectionController.name);

  constructor(private readonly collectionRepo: PrismaCollectionRepository) {}

  @Get()
  async getCollections(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '20',
  ) {
    try {
      const pageNum = parseInt(page) || 1;
      const limitNum = parseInt(limit) || 20;
      const result = await this.collectionRepo.findMany(pageNum, limitNum);
      return {
        success: true,
        data: result.data,
        meta: result.meta,
      };
    } catch (error) {
      this.logger.error('Failed to get collections', error);
      return {
        success: false,
        error: 'Failed to fetch collections',
      };
    }
  }

  @Get(':slug')
  async getCollectionBySlug(@Param('slug') slug: string) {
    try {
      const collection = await this.collectionRepo.findBySlug(slug);
      if (!collection) {
        return {
          success: false,
          error: 'Collection not found',
        };
      }
      return {
        success: true,
        data: collection,
      };
    } catch (error) {
      this.logger.error(`Failed to get collection ${slug}`, error);
      return {
        success: false,
        error: 'Failed to fetch collection details',
      };
    }
  }

  @Get('movie/:movieId')
  async getCollectionForMovie(@Param('movieId') movieId: string) {
    try {
      const collection =
        await this.collectionRepo.getCollectionForMovie(movieId);
      return {
        success: true,
        data: collection,
      };
    } catch (error) {
      this.logger.error(`Failed to get collection for movie ${movieId}`, error);
      return {
        success: false,
        error: 'Failed to get collection',
      };
    }
  }
}
