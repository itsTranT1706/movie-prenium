import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { SKIP_INTRO_REPOSITORY, SkipIntro, SkipIntroRepositoryPort } from '../../domain';
import { SubmitSkipIntroDto } from '../dto/skip-intro.dto';
import { SkipIntroTimesService } from '../services/skip-intro-times.service';

/** A contribution of a viewer. It waits for votes or an admin. */
@Injectable()
export class SubmitSkipIntroUseCase {
  constructor(
    @Inject(SKIP_INTRO_REPOSITORY) private readonly entries: SkipIntroRepositoryPort,
    private readonly times: SkipIntroTimesService,
  ) {}

  async execute(userId: string, dto: SubmitSkipIntroDto): Promise<Result<SkipIntro>> {
    const times = await this.times.read(dto);
    if (times.isFailure) return Result.fail(times.error);
    return Result.ok(await this.entries.create({ ...times.value, status: 'PENDING', contributorId: userId }));
  }
}
