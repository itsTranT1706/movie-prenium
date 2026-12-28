/** Someone answered a comment of somebody else. */
export const COMMENT_REPLIED = 'comment.reply_created';
export interface CommentReplied {
  commentId: string;
  movieId: string;
  content: string;
  replierId: string;
  parentAuthorId: string;
  repliedToUserId?: string;
}

/** The number of upvotes of a comment changed. */
export const COMMENT_UPVOTES_CHANGED = 'comment.upvotes_changed';
export interface CommentUpvotesChanged {
  commentId: string;
  movieId: string;
  content: string;
  authorId: string;
  voterId: string;
  upvotes: number;
  /** True for one more, false for one less. */
  isMore: boolean;
}
