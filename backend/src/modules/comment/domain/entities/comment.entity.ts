export const COMMENT_TYPES = ['TEXT', 'IMAGE', 'GIF', 'EMOJI'] as const;
export type CommentType = (typeof COMMENT_TYPES)[number];
export type VoteType = 'UPVOTE' | 'DOWNVOTE';

interface Person {
  id: string;
  name: string | null;
}

/** A comment about a movie, or a reply to one. There are no replies to replies. */
export interface Comment {
  id: string;
  userId: string;
  movieId: string;
  parentId: string | null;
  content: string;
  type: string;
  imageUrl: string | null;
  isSpoiler: boolean;
  upvotes: number;
  downvotes: number;
  createdAt: Date;
  updatedAt: Date;
  repliedToUserId: string | null;
  user?: Person & { avatar: string | null };
  repliedTo?: Person | null;
  replies?: Comment[];
  parent?: Comment | null;
}

export interface CommentedMovie {
  id: string;
  title: string;
  posterUrl: string | null;
  slug: string | null;
  externalId: string | null;
  provider: string;
}

export type RecentComment = Comment & { movie: CommentedMovie };

export type NewComment = Pick<Comment, 'userId' | 'movieId' | 'content'> & {
  type: CommentType;
  parentId?: string;
  imageUrl?: string;
  isSpoiler?: boolean;
  repliedToUserId?: string;
};
