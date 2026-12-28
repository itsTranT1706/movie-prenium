/** Asks for a notification to one user. */
export const NOTIFICATION_REQUESTED = 'notification.create';
export interface NotificationRequested {
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, string>;
}
