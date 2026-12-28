import type {
  NewSkipIntro,
  SkipIntro,
  SkipIntroDetails,
  SkipIntroStatus,
  SkipIntroTimes,
  VoteType,
} from '../entities/skip-intro.entity';

export interface SkipIntroRepositoryPort {
  findById(id: string): Promise<SkipIntro | null>;
  /** The newest approved one. */
  findApproved(movieId: string, episodeNumber: number | null): Promise<SkipIntro | null>;
  /** Newest first. */
  findDetails(filter: { status?: SkipIntroStatus; movieId?: string }): Promise<SkipIntroDetails[]>;
  create(entry: NewSkipIntro): Promise<SkipIntro>;
  /** Null when there is no such entry. */
  update(id: string, changes: Partial<SkipIntroTimes> & { status?: SkipIntroStatus }): Promise<SkipIntro | null>;
  /** Gives an episode these times, approved, whether it had an entry before or not. */
  replace(entry: NewSkipIntro): Promise<SkipIntro>;
  /** False when there is no such entry. */
  delete(id: string): Promise<boolean>;
  /** How many more votes are for it than against it now. Null when this user has voted before. */
  vote(id: string, userId: string, vote: VoteType): Promise<number | null>;
}

export const SKIP_INTRO_REPOSITORY = Symbol('SKIP_INTRO_REPOSITORY');
