import { Injectable } from '@nestjs/common';
import { CmsEpisode } from '../../domain';
import { EpisodePictureService } from '../services/episode-picture.service';
import { ExclusiveSourceService } from '../services/exclusive-source.service';

export type ExclusiveEpisode = Omit<CmsEpisode, 'thumbUrl'> & { thumbnail: string | null };

@Injectable()
export class GetExclusiveEpisodesUseCase {
  constructor(
    private readonly sources: ExclusiveSourceService,
    private readonly pictures: EpisodePictureService,
  ) {}

  async execute(slug: string): Promise<{ episodes: ExclusiveEpisode[] }> {
    const { episodes } = await this.sources.episodesOf(slug);
    return {
      episodes: await Promise.all(
        episodes.map(async ({ thumbUrl, ...episode }) => ({
          ...episode,
          thumbnail: await this.pictures.pathOf(thumbUrl),
        })),
      ),
    };
  }
}
