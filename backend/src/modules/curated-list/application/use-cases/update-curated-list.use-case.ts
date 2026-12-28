import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CURATED_LIST_REPOSITORY, CuratedList, CuratedListChanges, CuratedListRepositoryPort } from '../../domain';

@Injectable()
export class UpdateCuratedListUseCase {
  constructor(@Inject(CURATED_LIST_REPOSITORY) private readonly lists: CuratedListRepositoryPort) {}

  async execute(id: string, changes: CuratedListChanges): Promise<CuratedList> {
    const list = await this.lists.update(id, changes);
    if (!list) throw new NotFoundException('List not found');
    return list;
  }
}
