import { RepositoryPort } from '@/shared/ports';
import { SkipIntro } from '../entities/skip-intro.entity';

export interface SkipIntroRepositoryPort extends RepositoryPort<
  SkipIntro,
  string
> {
  findByMovieAndEpisode(
    movieId: string,
    episodeNumber?: number,
  ): Promise<SkipIntro | null>;
  findApprovedByMovieAndEpisode(
    movieId: string,
    episodeNumber?: number,
  ): Promise<SkipIntro | null>;
  findPending(): Promise<SkipIntro[]>;
  findAllWithFilters(params: {
    status?: string;
    movieId?: string;
  }): Promise<SkipIntro[]>;
  updateStatus(id: string, status: string): Promise<void>;
  incrementVoteCount(id: string): Promise<void>;
}

export const SKIP_INTRO_REPOSITORY = Symbol('SKIP_INTRO_REPOSITORY');
