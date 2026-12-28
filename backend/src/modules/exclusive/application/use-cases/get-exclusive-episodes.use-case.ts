import { Injectable } from '@nestjs/common';
import { CmsEpisode } from '../../domain';
import { ExclusiveSourceService } from '../services/exclusive-source.service';

@Injectable()
export class GetExclusiveEpisodesUseCase {
  constructor(private readonly sources: ExclusiveSourceService) {}

  async execute(slug: string): Promise<{ episodes: CmsEpisode[] }> {
    return { episodes: (await this.sources.episodesOf(slug)).episodes };
  }
}
