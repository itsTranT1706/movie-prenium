import { Inject, Injectable } from '@nestjs/common';
import { COLLECTION_REPOSITORY, CollectionRepositoryPort } from '../../domain';

@Injectable()
export class GetCollectionsUseCase {
  constructor(@Inject(COLLECTION_REPOSITORY) private readonly collections: CollectionRepositoryPort) {}

  async execute(page: number, limit: number) {
    const { collections, total } = await this.collections.findPage(page, limit);
    return { data: collections, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }
}
