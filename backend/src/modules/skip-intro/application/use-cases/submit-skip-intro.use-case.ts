import { Inject, Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { Result } from '@/shared/domain';
import {
  SkipIntro,
  SKIP_INTRO_REPOSITORY,
  SkipIntroRepositoryPort,
} from '../../domain';

export interface SubmitSkipIntroInput {
  movieId: string;
  episodeNumber?: number;
  introStart: number;
  introEnd: number;
  userId?: string;
}

@Injectable()
export class SubmitSkipIntroUseCase {
  constructor(
    @Inject(SKIP_INTRO_REPOSITORY)
    private readonly repo: SkipIntroRepositoryPort,
  ) {}

  async execute(input: SubmitSkipIntroInput): Promise<Result<SkipIntro>> {
    if (input.introStart >= input.introEnd) {
      return Result.fail(new Error('introStart phải nhỏ hơn introEnd'));
    }

    if (input.introStart < 0) {
      return Result.fail(new Error('introStart không được âm'));
    }

    const skipIntro = SkipIntro.create(uuidv4(), {
      movieId: input.movieId,
      episodeNumber: input.episodeNumber ?? null,
      introStart: input.introStart,
      introEnd: input.introEnd,
      status: 'PENDING',
      contributorId: input.userId ?? null,
      voteCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const saved = await this.repo.save(skipIntro);
    return Result.ok(saved);
  }
}
