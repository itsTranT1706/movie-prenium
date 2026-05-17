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
    const response = await this.request<NotificationResponse>(`/notifications?page=${page}&limit=${limit}`);
    return response.data || { items: [], meta: { total: 0, page: 1, limit: 5, totalPages: 0 } };
  }

  async getUnreadCount() {
    const response = await this.request<{ count: number }>('/notifications/unread-count');
    return response.data?.count || 0;
  }

  async markAsRead(id: string) {
    await this.request(`/notifications/${id}/read`, {
      method: 'PATCH',
    });
  }

  async markAllAsRead() {
    await this.request('/notifications/read-all', {
      method: 'PATCH',
    });
  }

  async deleteAll() {
    await this.request('/notifications', {
      method: 'DELETE',
    });
  }

  async sendAdminNotification(data: {
    title: string;
    message: string;
    type: string;
    targetUserId?: string;
    linkUrl?: string;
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
