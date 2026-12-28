import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { COMMENT_REPLIED, CommentReplied } from '@/shared/domain/events/comment.events';
import { Comment, COMMENT_REPOSITORY, CommentRepositoryPort } from '../../domain';
import { CreateReplyDto } from '../dto/comment.dto';
import { CommentDraftService } from '../services/comment-draft.service';

@Injectable()
export class CreateReplyUseCase {
  constructor(
    @Inject(COMMENT_REPOSITORY) private readonly comments: CommentRepositoryPort,
    private readonly drafts: CommentDraftService,
    private readonly events: EventEmitter2,
  ) {}

  async execute(userId: string, parentId: string, dto: CreateReplyDto): Promise<Comment> {
    const parent = await this.comments.findById(parentId);
    if (!parent) throw new NotFoundException('Parent comment not found');
    if (parent.parentId) {
      throw new BadRequestException('Cannot reply to a reply. Only two levels of comments are allowed.');
    }
    const draft = await this.drafts.prepare(userId, dto);
    // Only people of this thread can be named: a name brings a notification, which must not reach just anyone.
    const named = dto.repliedToUserId;
    const repliedToUserId = named && (await this.comments.isInThread(named, parentId)) ? named : undefined;
    const reply = await this.comments.create({ ...draft, movieId: parent.movieId, parentId, repliedToUserId });
    this.events.emit(COMMENT_REPLIED, {
      commentId: reply.id,
      movieId: parent.movieId,
      content: reply.content,
      replierId: userId,
      parentAuthorId: parent.userId,
      repliedToUserId,
    } satisfies CommentReplied);
    return reply;
  }
}
