/** What a click opens, a picture, and what the notification is about. */
export type NotificationData = Record<string, string | number | null>;

export interface Notification {
  id: string;
  userId: string;
  /** SYSTEM, COMMENT_REPLY, COMMENT_UPVOTE, EPISODE_RELEASE, MOVIE_AVAILABLE, WATCH_REMINDER, SYNC_LAYOUT... */
  type: string;
  title: string;
  message: string;
  data: NotificationData;
  isRead: boolean;
  createdAt: Date;
}

export type NotificationContent = Pick<Notification, 'type' | 'title' | 'message' | 'data'>;

/** Tells open clients to reload their settings; nothing a person has to see on the lock screen. */
export const SYNC_LAYOUT = 'SYNC_LAYOUT';

export interface MovieOfNotification {
  id: string;
  title: string;
  slug: string | null;
  externalId: string | null;
  posterUrl: string | null;
}
