import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { SKIP_INTRO_REPOSITORY, SkipIntroRepositoryPort } from '../../domain';

@Injectable()
export class ApproveSkipIntroUseCase {
  constructor(
    @Inject(SKIP_INTRO_REPOSITORY)
    private readonly repo: SkipIntroRepositoryPort,
  ) {}

  async execute(id: string): Promise<Result<void>> {
    const skipIntro = await this.repo.findById(id);
    if (!skipIntro) {
      return Result.fail(new Error('Không tìm thấy đóng góp'));
    }
    await this.repo.updateStatus(id, 'APPROVED');
    return Result.ok(undefined);
  }
}
