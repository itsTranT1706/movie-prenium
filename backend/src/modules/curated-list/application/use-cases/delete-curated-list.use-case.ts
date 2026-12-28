import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CURATED_LIST_REPOSITORY, CuratedListRepositoryPort } from '../../domain';

@Injectable()
export class DeleteCuratedListUseCase {
  constructor(@Inject(CURATED_LIST_REPOSITORY) private readonly lists: CuratedListRepositoryPort) {}

  async execute(id: string): Promise<void> {
    if (!(await this.lists.delete(id))) throw new NotFoundException('List not found');
  }
}
