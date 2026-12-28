import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Comment, COMMENT_REPOSITORY, CommentRepositoryPort } from '../../domain';
import { UpdateCommentDto } from '../dto/comment.dto';

@Injectable()
export class UpdateCommentUseCase {
  constructor(@Inject(COMMENT_REPOSITORY) private readonly comments: CommentRepositoryPort) {}

  async execute(id: string, userId: string, { content, isSpoiler }: UpdateCommentDto): Promise<Comment> {
    const comment = await this.comments.findById(id);
    if (!comment) throw new NotFoundException('Comment not found');
    if (comment.userId !== userId) {
      throw new ForbiddenException('You do not have permission to update this comment');
    }
    return this.comments.update(id, { content, isSpoiler });
  }
}
