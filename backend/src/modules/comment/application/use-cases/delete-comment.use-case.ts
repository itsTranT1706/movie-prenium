import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { AuthenticatedUser } from '@/shared/domain';
import { COMMENT_REPOSITORY, CommentRepositoryPort } from '../../domain';

/** Its author may, and an admin, who has no other way to moderate. */
@Injectable()
export class DeleteCommentUseCase {
  constructor(@Inject(COMMENT_REPOSITORY) private readonly comments: CommentRepositoryPort) {}

  async execute(id: string, { userId, role }: AuthenticatedUser): Promise<void> {
    const comment = await this.comments.findById(id);
    if (!comment) throw new NotFoundException('Comment not found');
    if (comment.userId !== userId && role !== 'ADMIN') {
      throw new ForbiddenException('You do not have permission to delete this comment');
    }
    await this.comments.delete(id);
  }
}
