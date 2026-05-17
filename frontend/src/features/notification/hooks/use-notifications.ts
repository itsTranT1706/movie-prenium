import { useState, useEffect, useCallback } from 'react';
import { notificationService, Notification } from '../api/notification.service';
import { useAuth } from '@/features/auth/hooks';

export const useNotifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const fetchUnreadCount = useCallback(async () => {
    if (!user) return;
    try {
      const count = await notificationService.getUnreadCount();
      setUnreadCount(count);
    } catch (error) {
      console.error('Failed to fetch unread count:', error);
    }
  }, [user]);

  const fetchNotifications = useCallback(async (isNextPage = false) => {
    if (!user || isLoading) return;
    
    setIsLoading(true);
    const currentPage = isNextPage ? page + 1 : 1;
    
    try {
      const response = await notificationService.getNotifications(currentPage);
      const items = response?.items || [];
      const meta = response?.meta || { page: 1, totalPages: 0 };
      
      if (isNextPage) {
        setNotifications((prev) => [...prev, ...items]);
        setPage(currentPage);
      } else {
        setNotifications(items);
        setPage(1);
      }
      
      setHasMore(meta.page < meta.totalPages);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user, page, isLoading]);

  const markAsRead = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };

  const deleteAll = async () => {
    try {
      await notificationService.deleteAll();
      // Filter out read notifications from the local state
      setNotifications((prev) => prev.filter((n) => !n.isRead));
      // Note: We don't set unreadCount to 0 here because unread notifications are not deleted
    } catch (error) {
      console.error('Failed to delete all notifications:', error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUnreadCount();
      fetchNotifications();
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [user]);

  return {
    notifications,
    unreadCount,
    isLoading,
    hasMore,
    fetchNotifications,
    fetchNextPage: () => fetchNotifications(true),
    markAsRead,
    markAllAsRead,
    deleteAll,
    refreshUnreadCount: fetchUnreadCount,
  };
};
