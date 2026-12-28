import { Inject, Injectable } from '@nestjs/common';
import type { CommentReplied, CommentUpvotesChanged } from '@/shared/domain/events/comment.events';
import {
  mentionText,
  movieLink,
  NOTIFICATION_REPOSITORY,
  NotificationRepositoryPort,
  replyText,
  UPVOTE_MILESTONES,
  upvoteText,
} from '../../domain';
import { NotifyUsersUseCase } from './notify-users.use-case';

const SOMEONE = 'Ai đó';

@Injectable()
export class NotifyAboutCommentUseCase {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY) private readonly notifications: NotificationRepositoryPort,
    private readonly notify: NotifyUsersUseCase,
  ) {}

  /** Tells the author of the comment, and the person named in the reply when that is someone else. */
  async replied(event: CommentReplied): Promise<void> {
    const { commentId, content, replierId, parentAuthorId, repliedToUserId } = event;
    const name = (await this.notifications.findUserName(replierId)) || SOMEONE;
    const { page } = await this.movie(event.movieId);
    if (parentAuthorId !== replierId) {
      await this.notify.execute([parentAuthorId], replyText(name, content, commentId, page));
    }
    if (repliedToUserId && repliedToUserId !== replierId && repliedToUserId !== parentAuthorId) {
      await this.notify.execute([repliedToUserId], mentionText(name, commentId, page));
    }
  }

  /** A like taken back takes back the notification of the milestone it had reached. */
  async upvotesChanged(event: CommentUpvotesChanged): Promise<void> {
    const { commentId, authorId, voterId, upvotes, isMore } = event;
    const milestone = isMore ? upvotes : upvotes + 1;
    if (!UPVOTE_MILESTONES.includes(milestone)) return;
    if (!isMore) return this.notifications.deleteUpvoteMilestone(authorId, commentId, milestone);
    const name = (await this.notifications.findUserName(voterId)) || SOMEONE;
    const comment = { id: commentId, content: event.content };
    await this.notify.execute([authorId], upvoteText(upvotes, name, comment, await this.movie(event.movieId)));
  }

  private async movie(name: string): Promise<{ title: string; page: string }> {
    const movie = await this.notifications.findMovie(name);
    return movie ? { title: movie.title, page: movieLink(movie) } : { title: 'Phim', page: `/movies/${name}` };
  }
}
