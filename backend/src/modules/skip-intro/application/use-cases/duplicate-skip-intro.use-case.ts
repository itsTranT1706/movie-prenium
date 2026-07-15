import { Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { PrismaService } from '@/shared/infrastructure/prisma';

@Injectable()
export class DuplicateSkipIntroUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    id: string,
    body: { episodeNumber?: number; episodeNumbers?: number[] },
  ): Promise<Result<any>> {
    const original = await this.prisma.skipIntro.findUnique({
      where: { id },
    });

    if (!original) {
      return Result.fail(new Error('Không tìm thấy bản ghi skip-intro gốc'));
    }

    const episodes =
      body.episodeNumbers && body.episodeNumbers.length > 0
        ? body.episodeNumbers
        : body.episodeNumber !== undefined
        ? [body.episodeNumber]
        : [original.episodeNumber];

    const results: any[] = [];

    for (const ep of episodes) {
      // Find if duplicate already exists for this movie and episode to avoid conflicts
      const existing = await this.prisma.skipIntro.findFirst({
        where: {
          movieId: original.movieId,
          episodeNumber: ep,
        },
      });

      if (existing) {
        // If it exists, we update it with the new intro times
        const updated = await this.prisma.skipIntro.update({
          where: { id: existing.id },
          data: {
            introStart: original.introStart,
            introEnd: original.introEnd,
            status: 'APPROVED', // Auto-approve duplicated ones by admin
          },
        });
        results.push(updated);
      } else {
        // Create new
        const created = await this.prisma.skipIntro.create({
          data: {
            movieId: original.movieId,
            episodeNumber: ep,
            introStart: original.introStart,
            introEnd: original.introEnd,
            status: 'APPROVED',
            contributorId: original.contributorId,
            voteCount: 0,
          },
        });
        results.push(created);
      }
    }

    return Result.ok(results);
  }
}
