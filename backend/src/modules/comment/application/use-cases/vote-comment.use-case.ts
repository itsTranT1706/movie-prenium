import {
  Injectable,
  Inject,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import {
  ICommentRepository,
  COMMENT_REPOSITORY,
} from '../../domain/ports/comment.repository.port';
import { Comment, VoteType } from '../../domain/entities';
import { EventEmitter2 } from '@nestjs/event-emitter';

export interface VoteCommentInput {
  commentId: string;
  userId: string;
  voteType: VoteType;
}

@Injectable()
export class VoteCommentUseCase {
  constructor(
    @Inject(COMMENT_REPOSITORY)
    private readonly commentRepository: ICommentRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async execute(input: VoteCommentInput): Promise<Comment> {
    // Find comment
    const comment = await this.commentRepository.findById(input.commentId);
    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    // Prevent self-voting
    if (comment.userId === input.userId) {
      throw new ForbiddenException('You cannot vote on your own comment');
    }

    // Check if user already voted
    const existingVote = await this.commentRepository.findVote(
      input.userId,
      input.commentId,
    );

    let isUpvoted = false;
    let isUnupvoted = false;

    if (existingVote) {
      if (existingVote.voteType === input.voteType) {
        // Same vote type: remove vote (toggle)
        await this.commentRepository.deleteVote(existingVote.id);
        if (existingVote.voteType === 'UPVOTE') {
          isUnupvoted = true;
        }
      } else {
        // Different vote type: delete old vote and create new one
        await this.commentRepository.deleteVote(existingVote.id);
        await this.commentRepository.createVote({
          userId: input.userId,
          commentId: input.commentId,
          voteType: input.voteType,
        });
        if (existingVote.voteType === 'UPVOTE') {
          isUnupvoted = true;
        }
        if (input.voteType === 'UPVOTE') {
          isUpvoted = true;
        }
      }
    } else {
      // No existing vote: create new vote
      await this.commentRepository.createVote({
        userId: input.userId,
        commentId: input.commentId,
        voteType: input.voteType,
      });
      if (input.voteType === 'UPVOTE') {
        isUpvoted = true;
      }
    }

    // Update vote counts
    await this.commentRepository.updateVoteCounts(input.commentId);

    // Return updated comment
    const updatedComment = await this.commentRepository.findById(
      input.commentId,
    );

    // Emit event for notifications
    if (isUpvoted) {
      this.eventEmitter.emit('comment.upvoted', {
        commentId: input.commentId,
        voterId: input.userId,
        authorId: comment.userId,
        upvotesCount: updatedComment!.upvotes,
      });
    } else if (isUnupvoted) {
      this.eventEmitter.emit('comment.unupvoted', {
        commentId: input.commentId,
        voterId: input.userId,
        authorId: comment.userId,
        upvotesCount: updatedComment!.upvotes,
      });
    }

    return updatedComment!;
  }
}

