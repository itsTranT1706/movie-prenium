import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { CURATED_LIST_REPOSITORY, CuratedList, CuratedListRepositoryPort, NewCuratedList } from '../../domain';

@Injectable()
export class CreateCuratedListUseCase {
  constructor(@Inject(CURATED_LIST_REPOSITORY) private readonly lists: CuratedListRepositoryPort) {}

  async execute(input: NewCuratedList): Promise<Result<CuratedList>> {
    if (await this.lists.existsByKey(input.key)) return Result.fail(new Error('List key already exists'));
    return Result.ok(await this.lists.create(input));
  }
}
