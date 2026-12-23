import BaseApiClient from '@/shared/lib/api/base-client';

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  data: any;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationResponse {
  items: Notification[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export class NotificationService extends BaseApiClient {
  async getNotifications(page = 1, limit = 5) {
    const response = await this.request<NotificationResponse>(`/sync?page=${page}&limit=${limit}`);
    return response.data || { items: [], meta: { total: 0, page: 1, limit: 5, totalPages: 0 } };
  }

  /** One-minute ticket for the live stream: EventSource cannot send headers and an access token must not be in a URL. */
  async getStreamTicket() {
    const response = await this.request<{ ticket: string }>('/sync/ticket', { method: 'POST' });
    return response.data?.ticket ?? null;
  }

  async getUnreadCount() {
    const response = await this.request<{ count: number }>('/sync/unread-count');
    return response.data?.count || 0;
  }

  async markAsRead(id: string) {
    await this.request(`/sync/${id}/read`, {
      method: 'PATCH',
    });
  }

  async markAllAsRead() {
    await this.request('/sync/read-all', {
      method: 'PATCH',
    });
  }

  async deleteAll() {
    await this.request('/sync', {
      method: 'DELETE',
    });
  }

  async sendAdminNotification(data: {
    title: string;
    message: string;
    type: string;
    targetUserId?: string;
    linkUrl?: string;
    iconUrl?: string;
  }) {
    const response = await this.request('/admin/notifications', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.data;
  }
}

export const notificationService = new NotificationService();
export default NotificationService;
