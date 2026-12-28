import { Inject, Injectable } from '@nestjs/common';
import { SKIP_INTRO_REPOSITORY, SkipIntroDetails, SkipIntroRepositoryPort } from '../../domain';
import { SkipIntrosQuery } from '../dto/skip-intro.dto';

@Injectable()
export class GetSkipIntroListUseCase {
  constructor(@Inject(SKIP_INTRO_REPOSITORY) private readonly entries: SkipIntroRepositoryPort) {}

  execute({ status, movieId }: SkipIntrosQuery): Promise<SkipIntroDetails[]> {
    return this.entries.findDetails({ status, movieId });
  }
}
