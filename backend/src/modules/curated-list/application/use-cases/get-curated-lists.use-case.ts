import { Inject, Injectable } from '@nestjs/common';
import { CURATED_LIST_REPOSITORY, CuratedList, CuratedListRepositoryPort } from '../../domain';

@Injectable()
export class GetCuratedListsUseCase {
  constructor(@Inject(CURATED_LIST_REPOSITORY) private readonly lists: CuratedListRepositoryPort) {}

  execute(activeOnly: boolean): Promise<CuratedList[]> {
    return this.lists.findAll({ activeOnly });
  }
}
