import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { SKIP_INTRO_REPOSITORY, SkipIntroRepositoryPort } from '../../domain';

@Injectable()
export class DeleteSkipIntroUseCase {
  constructor(@Inject(SKIP_INTRO_REPOSITORY) private readonly entries: SkipIntroRepositoryPort) {}

  async execute(id: string): Promise<Result<void>> {
    return (await this.entries.delete(id)) ? Result.ok() : Result.fail(new Error('Không tìm thấy'));
  }
}
