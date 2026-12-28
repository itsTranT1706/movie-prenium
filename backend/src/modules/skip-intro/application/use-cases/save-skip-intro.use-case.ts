import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@/shared/domain';
import { SKIP_INTRO_REPOSITORY, SkipIntro, SkipIntroRepositoryPort } from '../../domain';
import { AdminSkipIntroDto } from '../dto/skip-intro.dto';
import { SkipIntroTimesService } from '../services/skip-intro-times.service';

/** Times an admin entered; they need no approval. */
@Injectable()
export class SaveSkipIntroUseCase {
  constructor(
    @Inject(SKIP_INTRO_REPOSITORY) private readonly entries: SkipIntroRepositoryPort,
    private readonly times: SkipIntroTimesService,
  ) {}

  async execute(dto: AdminSkipIntroDto): Promise<Result<SkipIntro>> {
    const times = await this.times.read(dto);
    if (times.isFailure) return Result.fail(times.error);
    const entry = { ...times.value, status: 'APPROVED' } as const;
    if (!dto.id) return Result.ok(await this.entries.create(entry));
    const updated = await this.entries.update(dto.id, entry);
    return updated ? Result.ok(updated) : Result.fail(new Error('Không tìm thấy'));
  }
}
