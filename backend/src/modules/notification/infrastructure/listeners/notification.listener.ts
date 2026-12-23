import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { NotificationService } from '../../application/services/notification.service';
import { AppSettingsService } from '@/modules/app-settings/app-settings.service';
import * as crypto from 'crypto';
import { UserTierUpdatedEvent } from '@/shared/domain/events/user.events';

@Injectable()
export class NotificationListener {
  private readonly logger = new Logger(NotificationListener.name);

  constructor(
    private readonly notificationService: NotificationService,
    private readonly prisma: PrismaService,
    private readonly settings: AppSettingsService,
  ) {}

  @OnEvent('notification.create', { async: true })
  async handleNotificationCreateEvent(payload: {
    userId: string;
    type: string;
    title: string;
    message: string;
    data?: any;
  }) {
    try {
      this.logger.log(
        `🔔 Creating notification for user ${payload.userId} (type: ${payload.type})`,
      );
      await this.notificationService.create(payload);
    } catch (error) {
      this.logger.error(
        `❌ Failed to create notification: ${error.message}`,
        error.stack,
      );
    }
  }

  @OnEvent('comment.reply_created', { async: true })
  async handleCommentReply(payload: {
    parentAuthorId: string;
    replierId: string;
    movieId: string;
    content: string;
    repliedToUserId?: string;
    commentId: string;
    movieSlug?: string;
  }) {
    // BUG 2 FIX: Nếu tự mình trả lời mình thì không thông báo
    if (payload.parentAuthorId === payload.replierId) {
      return;
    }

    try {
      // 1. Fetch replier name
      const replier = await this.prisma.user.findUnique({
        where: { id: payload.replierId },
        select: { name: true },
      });
      const replierName = replier?.name || 'Ai đó';

      // 2. Resolve Movie Slug (Prefer provided movieSlug, fallback to DB if missing)
      let movieSlug = payload.movieSlug;

      if (!movieSlug) {
        const movie = await this.prisma.movie.findFirst({
          where: {
            OR: [{ slug: payload.movieId }, { externalId: payload.movieId }],
          },
          select: { slug: true },
        });
        movieSlug = movie?.slug || payload.movieId;
      }

      const linkUrl = `/movies/${movieSlug}?commentId=${payload.commentId}`;

      // 3. Create notification for parent author
      await this.notificationService.create({
        userId: payload.parentAuthorId,
        type: 'COMMENT_REPLY',
        title: 'Phản hồi mới 💬',
        message: `${replierName} đã trả lời bình luận của bạn: "${payload.content.substring(0, 50)}${payload.content.length > 50 ? '...' : ''}"`,
        data: {
          movieId: payload.movieId,
          commentId: payload.commentId,
          linkUrl: linkUrl,
        },
      });

      this.logger.log(
        `💬 Reply notification sent to ${payload.parentAuthorId} from ${replierName}`,
      );

      // 4. Create notification for mentioned user (@user)
      if (
        payload.repliedToUserId &&
        payload.repliedToUserId !== payload.replierId &&
        payload.repliedToUserId !== payload.parentAuthorId
      ) {
        await this.notificationService.create({
          userId: payload.repliedToUserId,
          type: 'COMMENT_REPLY',
          title: 'Phản hồi mới! 💬',
          message: `${replierName} đã trả lời bạn trong một bình luận.`,
          data: {
            movieId: payload.movieId,
            commentId: payload.commentId,
            linkUrl: linkUrl,
          },
        });
        this.logger.log(
          `🏷️ Direct reply notification sent to ${payload.repliedToUserId}`,
        );
      }
    } catch (error) {
      this.logger.error(
        `❌ Failed to send reply notification: ${error.message}`,
      );
    }
  }

  @OnEvent('comment.upvoted', { async: true })
  async handleCommentUpvote(payload: {
    commentId: string;
    voterId: string;
    authorId: string;
    upvotesCount: number;
  }) {
    if (payload.authorId === payload.voterId) {
      return;
    }

    const milestoneCount = payload.upvotesCount;
    const UPVOTE_MILESTONES = [1, 5, 10, 50, 100, 500, 1000];

    // Only notify on milestones
    if (!UPVOTE_MILESTONES.includes(milestoneCount)) {
      return;
    }

    try {
      // 1. Fetch voter name
      const voter = await this.prisma.user.findUnique({
        where: { id: payload.voterId },
        select: { name: true },
      });
      const voterName = voter?.name || 'Ai đó';

      // 2. Fetch comment details to get content and movieId
      const comment = await this.prisma.comment.findUnique({
        where: { id: payload.commentId },
        select: { content: true, movieId: true },
      });

      if (!comment) {
        this.logger.warn(
          `⚠️ Comment ${payload.commentId} not found for upvote notification`,
        );
        return;
      }

      // 3. Resolve Movie Slug and Title
      const movie = await this.prisma.movie.findFirst({
        where: {
          OR: [{ slug: comment.movieId }, { externalId: comment.movieId }],
        },
        select: { slug: true, title: true },
      });
      const movieSlug = movie?.slug || comment.movieId;
      const movieTitle = movie?.title || 'Phim';

      const linkUrl = `/movies/${movieSlug}?commentId=${payload.commentId}`;

      let title = 'Lượt thích mới! 👍';
      let message = '';

      if (milestoneCount === 1) {
        title = 'Lượt thích đầu tiên! 👍';
        message = `${voterName} đã thích bình luận của bạn: "${comment.content.substring(0, 50)}${comment.content.length > 50 ? '...' : ''}"`;
      } else if (milestoneCount === 5) {
        title = 'Bình luận nổi bật! 🔥';
        message = `Bình luận của bạn về phim "${movieTitle}" đã đạt mốc 5 lượt thích! 🎉`;
      } else if (milestoneCount === 10) {
        title = 'Bình luận xuất sắc! 🚀';
        message = `Bình luận của bạn về phim "${movieTitle}" đã đạt mốc 10 lượt thích! 🎉`;
      } else {
        title = 'Bình luận siêu cấp! ⭐';
        message = `Bình luận của bạn về phim "${movieTitle}" đã đạt mốc ${milestoneCount} lượt thích! 🎉`;
      }

      // 4. Create notification for comment author
      await this.notificationService.create({
        userId: payload.authorId,
        type: 'COMMENT_UPVOTE',
        title,
        message,
        data: {
          movieId: comment.movieId,
          commentId: payload.commentId,
          milestone: milestoneCount,
          linkUrl: linkUrl,
        },
      });

      this.logger.log(
        `👍 Milestone ${milestoneCount} upvote notification sent to ${payload.authorId}`,
      );
    } catch (error) {
      this.logger.error(
        `❌ Failed to send upvote notification: ${error.message}`,
      );
    }
  }

  @OnEvent('comment.unupvoted', { async: true })
  async handleCommentUnupvote(payload: {
    commentId: string;
    voterId: string;
    authorId: string;
    upvotesCount: number;
  }) {
    const brokenMilestone = payload.upvotesCount + 1;
    const UPVOTE_MILESTONES = [1, 5, 10, 50, 100, 500, 1000];

    // Only act if a milestone is broken
    if (!UPVOTE_MILESTONES.includes(brokenMilestone)) {
      return;
    }

    try {
      const deleteResult = await this.prisma.notification.deleteMany({
        where: {
          userId: payload.authorId,
          type: 'COMMENT_UPVOTE',
          AND: [
            {
              data: {
                path: ['commentId'],
                equals: payload.commentId,
              },
            },
            {
              data: {
                path: ['milestone'],
                equals: brokenMilestone,
              },
            },
          ],
        },
      });

      this.logger.log(
        `🗑️ Unupvoted. Milestone ${brokenMilestone} broken. Removed ${deleteResult.count} upvote notifications for comment ${payload.commentId}`,
      );
    } catch (error) {
      this.logger.error(
        `❌ Failed to remove upvote notification: ${error.message}`,
      );
    }
  }

  @OnEvent('episode.released', { async: true })
  async handleEpisodeReleased(payload: {
    movieId: string;
    movieTitle: string;
    episodeNumber: number;
    movieSlug: string;
    lang: string;
    isCompleted?: boolean;
  }) {
    try {
      this.logger.log(
        `🎬 Episode released event received for movie: ${payload.movieId} (completed: ${payload.isCompleted})`,
      );
      if (!(await this.settings.get()).newEpisodeAlerts) {
        this.logger.log('   └─ New-episode alerts are turned off in the admin settings');
        return;
      }

      // 1. Lấy những người yêu thích phim này và CÓ BẬT CHUÔNG thông báo (notifyOnNewEpisode = true)
      const favoriteSubscribers = await this.prisma.favorite.findMany({
        where: {
          movieId: payload.movieId,
          notifyOnNewEpisode: true,
        },
        select: { userId: true },
      });

      // 2. Lấy những người đang xem phim này nhưng chưa hoàn thành (có trong WatchHistory và completed = false)
      const watchHistorySubscribers = await this.prisma.watchHistory.findMany({
        where: {
          movieId: payload.movieId,
          completed: false,
        },
        select: { userId: true },
      });

      // 3. Hợp nhất danh sách userId và loại bỏ trùng lặp
      const allUserIds = Array.from(
        new Set([
          ...favoriteSubscribers.map((s) => s.userId),
          ...watchHistorySubscribers.map((s) => s.userId),
        ]),
      );

      if (allUserIds.length === 0) {
        this.logger.log(
          `   └─ No active subscribers (favorites or watch history) for movie ${payload.movieId}`,
        );
        return;
      }

      // Lấy thông tin phim để dựng URL chuẩn xác theo chuẩn đặt tên phim
      const localMovie = await this.prisma.movie.findUnique({
        where: { id: payload.movieId },
        select: { slug: true, externalId: true, posterUrl: true },
      });

      const effectiveSlug = localMovie?.slug || payload.movieSlug;
      let urlIdentifier = effectiveSlug;

      if (localMovie?.externalId && /^\d+$/.test(localMovie.externalId)) {
        urlIdentifier = `${effectiveSlug}.tmdb.${Number(
          localMovie.externalId,
        ).toString(36)}`;
      }

      const isCompleted = payload.isCompleted ?? false;
      const title = isCompleted
        ? '🎉 Phim đã trọn bộ!'
        : '🎉 Có tập mới cực hot!';
      const message = isCompleted
        ? `Bộ phim "${payload.movieTitle}" bạn yêu thích đã HOÀN TẤT (trọn bộ ${payload.episodeNumber} tập) ${payload.lang}. Xem trọn bộ ngay thôi! 🍿`
        : `Tập ${payload.episodeNumber} của bộ phim "${payload.movieTitle}" bạn yêu thích đã có ${payload.lang}. Xem ngay thôi!`;
      const linkUrl = `/movies/${urlIdentifier}`;

      const notifications = allUserIds.map((userId) => ({
        id: crypto.randomUUID(),
        userId: userId,
        type: 'EPISODE_RELEASE',
        title,
        message,
        data: {
          movieId: payload.movieId,
          episodeNumber: payload.episodeNumber,
          linkUrl,
          posterUrl: localMovie?.posterUrl,
        },
        isRead: false,
      }));

      const created = await this.prisma.notification.createMany({
        data: notifications,
      });
      this.logger.log(
        `✅ Bulk inserted ${created.count} EPISODE_RELEASE notifications successfully!`,
      );

      // Phát sự kiện SSE thời gian thực cho từng client
      notifications.forEach((notification) => {
        this.notificationService.emitLive({
          ...notification,
          createdAt: new Date(),
        });
      });
    } catch (error) {
      this.logger.error(
        `❌ Failed to send EPISODE_RELEASE notification: ${error.message}`,
      );
    }
  }

  @OnEvent('movie.available', { async: true })
  async handleMovieAvailable(payload: {
    movieId: string;
    tmdbId: string;
    kkSlug: string;
    movieTitle: string;
    lang: string;
  }) {
    try {
      this.logger.log(
        `🎬 Movie available event received for movie: ${payload.movieId}`,
      );

      // 1. Tìm tất cả người đăng ký nhận thông báo (chưa được notify)
      const subscribers = await this.prisma.favorite.findMany({
        where: {
          movieId: payload.movieId,
          notifyWhenAvailable: true,
          availabilityStatus: 'PENDING',
        },
        select: { userId: true, id: true },
      });

      if (subscribers.length === 0) {
        this.logger.log(
          `   └─ No active availability subscribers for movie ${payload.movieId}`,
        );
        return;
      }

      // 2. Lấy movie info để dựng URL
      const movie = await this.prisma.movie.findUnique({
        where: { id: payload.movieId },
        select: { slug: true, externalId: true, posterUrl: true },
      });

      const slug = movie?.slug || payload.kkSlug;
      const linkUrl = `/movies/${slug}`;

      // 3. Bulk insert notifications
      const notifications = subscribers.map((sub) => ({
        id: crypto.randomUUID(),
        userId: sub.userId,
        type: 'MOVIE_AVAILABLE',
        title: '🎬 Phim bạn chờ đã có!',
        message: `"${payload.movieTitle}" đã xuất hiện trên hệ thống ${payload.lang}. Xem ngay thôi! 🍿`,
        data: {
          movieId: payload.movieId,
          kkSlug: payload.kkSlug,
          linkUrl,
          posterUrl: movie?.posterUrl,
        },
        isRead: false,
      }));

      await this.prisma.notification.createMany({ data: notifications });

      // 4. Đánh dấu đã notify (tránh gửi lại)
      await this.prisma.favorite.updateMany({
        where: {
          movieId: payload.movieId,
          notifyWhenAvailable: true,
          availabilityStatus: 'PENDING',
        },
        data: { availabilityStatus: 'NOTIFIED' },
      });

      // 5. Phát SSE real-time
      notifications.forEach((n) =>
        this.notificationService.emitLive({ ...n, createdAt: new Date() }),
      );

      this.logger.log(
        `✅ Sent ${notifications.length} MOVIE_AVAILABLE notifications for "${payload.movieTitle}"`,
      );
    } catch (error) {
      this.logger.error(
        `❌ Failed to send MOVIE_AVAILABLE notification: ${error.message}`,
      );
    }
  }

  @OnEvent('user.tier.updated', { async: true })
  async handleUserTierUpdated(payload: UserTierUpdatedEvent) {
    try {
      this.logger.log(
        `🔄 User ${payload.userId} tier updated to ${payload.newTier}. Sending notification.`,
      );
      await this.notificationService.create({
        userId: payload.userId,
        type: 'SYNC_LAYOUT',
        title: 'Đồng bộ hóa giao diện 🔄',
        message: 'Cấu hình giao diện của bạn đã được đồng bộ hóa thành công.',
        data: {},
      });
    } catch (error) {
      this.logger.error(
        `❌ Failed to send SYNC_LAYOUT notification: ${error.message}`,
      );
    }
  }
}
