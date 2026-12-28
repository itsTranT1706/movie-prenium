import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { SKIP_INTRO_REPOSITORY, SkipIntro, SkipIntroRepositoryPort } from '../../domain';
import { DuplicateSkipIntroDto } from '../dto/skip-intro.dto';

/** Gives other episodes of a show the same times: most openings are alike all season. */
@Injectable()
export class DuplicateSkipIntroUseCase {
  constructor(@Inject(SKIP_INTRO_REPOSITORY) private readonly entries: SkipIntroRepositoryPort) {}

  async execute(id: string, { episodeNumber, episodeNumbers }: DuplicateSkipIntroDto): Promise<Result<SkipIntro[]>> {
    const original = await this.entries.findById(id);
    if (!original) return Result.fail(new Error('Không tìm thấy bản ghi skip-intro gốc'));
    const { movieId, introStart, introEnd, contributorId } = original;
    const episodes = episodeNumbers?.length ? new Set(episodeNumbers) : [episodeNumber ?? original.episodeNumber];
    const copies: SkipIntro[] = [];
    for (const episode of episodes) {
      const copy = {
        movieId,
        episodeNumber: episode,
        introStart,
        introEnd,
        contributorId,
        status: 'APPROVED',
      } as const;
      copies.push(await this.entries.replace(copy));
    }
    return Result.ok(copies);
  }
}
