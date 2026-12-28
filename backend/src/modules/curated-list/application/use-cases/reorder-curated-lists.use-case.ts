import { Inject, Injectable } from '@nestjs/common';
import { CURATED_LIST_REPOSITORY, CuratedListRepositoryPort } from '../../domain';

@Injectable()
export class ReorderCuratedListsUseCase {
  constructor(@Inject(CURATED_LIST_REPOSITORY) private readonly lists: CuratedListRepositoryPort) {}

  execute(updates: { id: string; order: number }[]): Promise<void> {
    return this.lists.updateOrder(updates);
  }
}
