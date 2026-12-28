import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  CMS_VIDEO,
  CmsEpisode,
  CmsVideoPort,
  EXCLUSIVE_LINK_REPOSITORY,
  ExclusiveLinkRepositoryPort,
} from '../../domain';
import { fromCms } from './cms-errors';

/** Finds the videos of a linked movie. */
@Injectable()
export class ExclusiveSourceService {
  constructor(
    @Inject(EXCLUSIVE_LINK_REPOSITORY) private readonly links: ExclusiveLinkRepositoryPort,
    @Inject(CMS_VIDEO) private readonly cms: CmsVideoPort,
  ) {}

  async episodesOf(slug: string): Promise<{ movieId: string; episodes: CmsEpisode[] }> {
    const link = await this.links.findActiveBySlug(slug);
    if (!link) throw new NotFoundException();
    const movie = await fromCms(this.cms.getMovie(link.cmsMovieId));
    return { movieId: link.movieId, episodes: movie?.episodes ?? [] };
  }

  /** The source must belong to this very movie: otherwise any linked movie would open every video of the CMS. */
  async movieOfSource(slug: string, sourceId: string): Promise<string> {
    const { movieId, episodes } = await this.episodesOf(slug);
    if (!episodes.some((e) => e.sources.some((s) => s.id === sourceId))) throw new NotFoundException();
    return movieId;
  }
}

/** Runs a CMS call about one source; a source that is gone is a 404. */
export async function fromSource<T>(call: Promise<T | null>): Promise<T> {
  const data = await fromCms(call);
  if (!data) throw new NotFoundException();
  return data;
}
