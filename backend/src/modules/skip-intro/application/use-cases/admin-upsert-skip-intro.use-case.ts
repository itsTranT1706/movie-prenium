import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { Result } from '@/shared/domain';
import { PrismaService } from '@/shared/infrastructure/prisma';

export interface AdminUpsertSkipIntroInput {
  id?: string;
  movieId: string;
  episodeNumber?: number;
  introStart: number;
  introEnd: number;
}

@Injectable()
export class AdminUpsertSkipIntroUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(input: AdminUpsertSkipIntroInput): Promise<Result<any>> {
    if (input.introStart >= input.introEnd) {
      return Result.fail(new Error('introStart phải nhỏ hơn introEnd'));
    }

    const data = {
      movieId: input.movieId,
      episodeNumber: input.episodeNumber ?? null,
      introStart: input.introStart,
      introEnd: input.introEnd,
      status: 'APPROVED' as any,
    };

    if (input.id) {
      const updated = await this.prisma.skipIntro.update({
        where: { id: input.id },
        data,
      });
      return Result.ok(updated);
    }

    const created = await this.prisma.skipIntro.create({
      data: {
        id: uuidv4(),
        ...data,
      },
    });
    return Result.ok(created);
  }
}
