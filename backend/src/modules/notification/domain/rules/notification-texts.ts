import type { EpisodeReleased, MovieAvailable } from '@/shared/domain/events/movie.events';
import type { MovieOfNotification, NotificationContent } from '../entities/notification.entity';

const QUOTE = 50;
const quote = (text: string) => `"${text.length > QUOTE ? `${text.slice(0, QUOTE)}...` : text}"`;

/** Only round numbers of likes are worth a notification. */
export const UPVOTE_MILESTONES = [1, 5, 10, 50, 100, 500, 1000];

/** The page of a movie, in the form the website uses. */
export function movieLink({ id, slug, externalId }: Pick<MovieOfNotification, 'id' | 'slug' | 'externalId'>): string {
  const tmdb = slug && externalId && /^\d+$/.test(externalId) ? `.tmdb.${Number(externalId).toString(36)}` : '';
  return `/movies/${slug ?? id}${tmdb}`;
}

export const replyText = (replier: string, content: string, commentId: string, page: string): NotificationContent => ({
  type: 'COMMENT_REPLY',
  title: 'Phản hồi mới 💬',
  message: `${replier} đã trả lời bình luận của bạn: ${quote(content)}`,
  data: { commentId, linkUrl: `${page}?commentId=${commentId}` },
});

export const mentionText = (replier: string, commentId: string, page: string): NotificationContent => ({
  type: 'COMMENT_REPLY',
  title: 'Phản hồi mới! 💬',
  message: `${replier} đã trả lời bạn trong một bình luận.`,
  data: { commentId, linkUrl: `${page}?commentId=${commentId}` },
});

export function upvoteText(
  upvotes: number,
  voter: string,
  comment: { id: string; content: string },
  movie: { title: string; page: string },
): NotificationContent {
  const reached = `Bình luận của bạn về phim "${movie.title}" đã đạt mốc ${upvotes} lượt thích! 🎉`;
  const [title, message] =
    upvotes === 1
      ? ['Lượt thích đầu tiên! 👍', `${voter} đã thích bình luận của bạn: ${quote(comment.content)}`]
      : upvotes === 5
        ? ['Bình luận nổi bật! 🔥', reached]
        : upvotes === 10
          ? ['Bình luận xuất sắc! 🚀', reached]
          : ['Bình luận siêu cấp! ⭐', reached];
  return {
    type: 'COMMENT_UPVOTE',
    title,
    message,
    data: { commentId: comment.id, milestone: upvotes, linkUrl: `${movie.page}?commentId=${comment.id}` },
  };
}

export function episodeText(event: EpisodeReleased, movie: MovieOfNotification): NotificationContent {
  const { movieId, movieTitle, episodeNumber, lang, isCompleted } = event;
  return {
    type: 'EPISODE_RELEASE',
    title: isCompleted ? '🎉 Phim đã trọn bộ!' : '🎉 Có tập mới cực hot!',
    message: isCompleted
      ? `Bộ phim "${movieTitle}" bạn yêu thích đã HOÀN TẤT (trọn bộ ${episodeNumber} tập) ${lang}. Xem trọn bộ ngay thôi! 🍿`
      : `Tập ${episodeNumber} của bộ phim "${movieTitle}" bạn yêu thích đã có ${lang}. Xem ngay thôi!`,
    data: { movieId, episodeNumber, linkUrl: movieLink(movie), posterUrl: movie.posterUrl },
  };
}

export const availableText = (
  { movieId, movieTitle, lang }: MovieAvailable,
  movie: MovieOfNotification,
): NotificationContent => ({
  type: 'MOVIE_AVAILABLE',
  title: '🎬 Phim bạn chờ đã có!',
  message: `"${movieTitle}" đã xuất hiện trên hệ thống ${lang}. Xem ngay thôi! 🍿`,
  data: { movieId, linkUrl: movieLink(movie), posterUrl: movie.posterUrl },
});
