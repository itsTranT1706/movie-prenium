import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import {
  SKIP_INTRO_REPOSITORY,
  SkipIntroRepositoryPort,
  SkipIntroStatus,
  VOTES_TO_APPROVE,
  VoteType,
} from '../../domain';

const fail = (message: string) => Result.fail<never>(new Error(message));

@Injectable()
export class VoteSkipIntroUseCase {
  constructor(@Inject(SKIP_INTRO_REPOSITORY) private readonly entries: SkipIntroRepositoryPort) {}

  async execute(id: string, userId: string, vote: VoteType): Promise<Result<{ status: SkipIntroStatus }>> {
    const entry = await this.entries.findById(id);
    if (!entry) return fail('Không tìm thấy đóng góp');
    if (entry.status !== 'PENDING') return fail('Đóng góp này đã được xử lý');
    if (entry.contributorId === userId) return fail('Bạn không thể vote cho đóng góp của mình');
    const lead = await this.entries.vote(id, userId, vote);
    if (lead === null) return fail('Bạn đã vote rồi');
    if (lead < VOTES_TO_APPROVE) return Result.ok({ status: entry.status });
    await this.entries.update(id, { status: 'APPROVED' });
    return Result.ok({ status: 'APPROVED' });
  }
}
