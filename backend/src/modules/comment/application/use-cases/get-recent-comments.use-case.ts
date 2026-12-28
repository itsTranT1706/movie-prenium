import { Inject, Injectable } from '@nestjs/common';
import { COMMENT_REPOSITORY, CommentRepositoryPort, RecentComment } from '../../domain';

@Injectable()
export class GetRecentCommentsUseCase {
  constructor(@Inject(COMMENT_REPOSITORY) private readonly comments: CommentRepositoryPort) {}

  execute(limit: number): Promise<RecentComment[]> {
    return this.comments.findRecent(limit);
  }
}
