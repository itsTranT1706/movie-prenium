import type { Comment, NewComment, RecentComment, VoteType } from '../entities/comment.entity';

export interface CommentRepositoryPort {
  findById(id: string): Promise<Comment | null>;
  /** The newest [limit] comments of a movie, which old rows name by any of [movieIds], with their replies. */
  findByMovie(movieIds: string[], limit: number): Promise<Comment[]>;
  countByMovie(movieIds: string[]): Promise<number>;
  /** Replies included. */
  findRecent(limit: number): Promise<RecentComment[]>;
  hasPosted(userId: string, content: string, since: Date): Promise<boolean>;
  /** Whether someone wrote the comment [threadId] or a reply to it. */
  isInThread(userId: string, threadId: string): Promise<boolean>;
  create(comment: NewComment): Promise<Comment>;
  update(id: string, changes: { content?: string; isSpoiler?: boolean }): Promise<Comment>;
  /** Replies go with it. */
  delete(id: string): Promise<void>;
  /**
   * Casts a vote, changes it, or takes it back when it is the same again. Returns the comment with its new counts, and
   * the votes of the user before and after.
   */
  vote(id: string, userId: string, vote: VoteType): Promise<{ comment: Comment; before?: VoteType; after?: VoteType }>;
}

export const COMMENT_REPOSITORY = Symbol('COMMENT_REPOSITORY');
