import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  COMMENT_REPLIED,
  COMMENT_UPVOTES_CHANGED,
  CommentReplied,
  CommentUpvotesChanged,
} from '@/shared/domain/events/comment.events';
import {
  EPISODE_RELEASED,
  EpisodeReleased,
  MOVIE_AVAILABLE,
  MovieAvailable,
} from '@/shared/domain/events/movie.events';
import { NOTIFICATION_REQUESTED, NotificationRequested } from '@/shared/domain/events/notification.events';
import { USER_TIER_UPDATED, UserTierUpdatedEvent } from '@/shared/domain/events/user.events';
import { NotifyAboutCommentUseCase, NotifyAboutMovieUseCase, NotifyUsersUseCase } from '../../application';
import { SYNC_LAYOUT } from '../../domain';

/** Turns what happens elsewhere into notifications. Nothing that fails here may reach whoever caused the event. */
@Injectable()
export class NotificationListener {
  private readonly logger = new Logger(NotificationListener.name);

  constructor(
    private readonly notify: NotifyUsersUseCase,
    private readonly aboutComment: NotifyAboutCommentUseCase,
    private readonly aboutMovie: NotifyAboutMovieUseCase,
  ) {}

  @OnEvent(NOTIFICATION_REQUESTED, { async: true })
  onRequested({ userId, data = {}, ...content }: NotificationRequested): Promise<void> {
    return this.handle(NOTIFICATION_REQUESTED, this.notify.execute([userId], { ...content, data }));
  }

  @OnEvent(COMMENT_REPLIED, { async: true })
  onReplied(event: CommentReplied): Promise<void> {
    return this.handle(COMMENT_REPLIED, this.aboutComment.replied(event));
  }

  @OnEvent(COMMENT_UPVOTES_CHANGED, { async: true })
  onUpvotesChanged(event: CommentUpvotesChanged): Promise<void> {
    return this.handle(COMMENT_UPVOTES_CHANGED, this.aboutComment.upvotesChanged(event));
  }

  @OnEvent(EPISODE_RELEASED, { async: true })
  onEpisodeReleased(event: EpisodeReleased): Promise<void> {
    return this.handle(EPISODE_RELEASED, this.aboutMovie.episodeReleased(event));
  }

  @OnEvent(MOVIE_AVAILABLE, { async: true })
  onMovieAvailable(event: MovieAvailable): Promise<void> {
    return this.handle(MOVIE_AVAILABLE, this.aboutMovie.available(event));
  }

  @OnEvent(USER_TIER_UPDATED, { async: true })
  onTierUpdated({ userId }: UserTierUpdatedEvent): Promise<void> {
    const content = {
      type: SYNC_LAYOUT,
      title: 'Đồng bộ hóa giao diện 🔄',
      message: 'Cấu hình giao diện của bạn đã được đồng bộ hóa thành công.',
      data: {},
    };
    return this.handle(USER_TIER_UPDATED, this.notify.execute([userId], content));
  }

  private async handle(event: string, work: Promise<unknown>): Promise<void> {
    try {
      await work;
    } catch (error) {
      this.logger.error(`No notification for "${event}"`, (error as Error).stack);
    }
  }
}
