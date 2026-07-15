import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { SKIP_INTRO_REPOSITORY, SkipIntroRepositoryPort } from '../../domain';
import { PrismaService } from '@/shared/infrastructure/prisma';

export interface VoteSkipIntroInput {
  skipIntroId: string;
  userId: string;
  voteType: 'UPVOTE' | 'DOWNVOTE';
}

const AUTO_APPROVE_THRESHOLD = 3;

@Injectable()
export class VoteSkipIntroUseCase {
  constructor(
    @Inject(SKIP_INTRO_REPOSITORY)
    private readonly repo: SkipIntroRepositoryPort,
    private readonly prisma: PrismaService,
  ) {}

  async execute(
    input: VoteSkipIntroInput,
  ): Promise<Result<{ status: string }>> {
    const existing = await this.prisma.skipIntroVote.findUnique({
      where: {
        skipIntroId_userId: {
          skipIntroId: input.skipIntroId,
          userId: input.userId,
        },
      },
    });

    if (existing) {
      return Result.fail(new Error('Bạn đã vote rồi'));
    }

    const skipIntro = await this.repo.findById(input.skipIntroId);
    if (!skipIntro) {
      return Result.fail(new Error('Không tìm thấy đóng góp'));
    }

    if (skipIntro.status !== 'PENDING') {
      return Result.fail(new Error('Đóng góp này đã được xử lý'));
    }

    await this.prisma.skipIntroVote.create({
      data: {
        skipIntroId: input.skipIntroId,
        userId: input.userId,
        voteType: input.voteType,
      },
    });

    await this.repo.incrementVoteCount(input.skipIntroId);

    const voteCount = skipIntro.voteCount + 1;

    if (input.voteType === 'UPVOTE' && voteCount >= AUTO_APPROVE_THRESHOLD) {
      await this.repo.updateStatus(input.skipIntroId, 'APPROVED');
      return Result.ok({ status: 'APPROVED' });
    }

    return Result.ok({ status: skipIntro.status });
  }
}
