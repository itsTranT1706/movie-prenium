export const SKIP_INTRO_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type SkipIntroStatus = (typeof SKIP_INTRO_STATUSES)[number];
export type VoteType = 'UPVOTE' | 'DOWNVOTE';

/** Where the opening of an episode starts and ends, in seconds, as a viewer or an admin marked it. */
export interface SkipIntro {
  id: string;
  movieId: string;
  /** Null for a film. */
  episodeNumber: number | null;
  introStart: number;
  introEnd: number;
  status: SkipIntroStatus;
  contributorId: string | null;
  voteCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export type SkipIntroTimes = Pick<SkipIntro, 'movieId' | 'episodeNumber' | 'introStart' | 'introEnd'>;
export type NewSkipIntro = SkipIntroTimes & { status: SkipIntroStatus; contributorId?: string | null };

/** As the admin list shows it. */
export interface SkipIntroDetails extends Omit<SkipIntro, 'updatedAt'> {
  movieTitle: string | null;
  moviePoster: string | null;
  upvotes: number;
  downvotes: number;
  contributor: { id: string; name: string | null; email: string | null } | null;
}

/** With this many more viewers for it than against it, a contribution goes live without an admin. */
export const VOTES_TO_APPROVE = 3;
