import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { SKIP_INTRO_REPOSITORY, SkipIntroRepositoryPort } from '../../domain';

/** The decision of an admin about a contribution. */
@Injectable()
export class ReviewSkipIntroUseCase {
  constructor(@Inject(SKIP_INTRO_REPOSITORY) private readonly entries: SkipIntroRepositoryPort) {}

  async execute(id: string, status: 'APPROVED' | 'REJECTED'): Promise<Result<void>> {
    return (await this.entries.update(id, { status }))
      ? Result.ok()
      : Result.fail(new Error('Không tìm thấy đóng góp'));
  }
}
