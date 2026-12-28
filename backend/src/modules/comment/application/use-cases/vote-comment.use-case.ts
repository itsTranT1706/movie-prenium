import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { COMMENT_UPVOTES_CHANGED, CommentUpvotesChanged } from '@/shared/domain/events/comment.events';
import { Comment, COMMENT_REPOSITORY, CommentRepositoryPort, VoteType } from '../../domain';

@Injectable()
export class VoteCommentUseCase {
  constructor(
    @Inject(COMMENT_REPOSITORY) private readonly comments: CommentRepositoryPort,
    private readonly events: EventEmitter2,
  ) {}

  /** The same vote again takes it back. */
  async execute(id: string, userId: string, vote: VoteType): Promise<Comment> {
    const target = await this.comments.findById(id);
    if (!target) throw new NotFoundException('Comment not found');
    if (target.userId === userId) throw new ForbiddenException('You cannot vote on your own comment');

    const { comment, before, after } = await this.comments.vote(id, userId, vote);
    if ((before === 'UPVOTE') !== (after === 'UPVOTE')) {
      this.events.emit(COMMENT_UPVOTES_CHANGED, {
        commentId: id,
        movieId: comment.movieId,
        content: comment.content,
        authorId: comment.userId,
        voterId: userId,
        upvotes: comment.upvotes,
        isMore: after === 'UPVOTE',
      } satisfies CommentUpvotesChanged);
    }
    return comment;
  }
}
