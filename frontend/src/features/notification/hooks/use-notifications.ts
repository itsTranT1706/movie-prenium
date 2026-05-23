import { useEffect, useCallback, useRef } from 'react';
import { notificationService, Notification } from '../api/notification.service';
import { useAuth } from '@/features/auth/hooks';
import { toast } from 'sonner';
import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export const useNotifications = () => {
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();

  const tokenRef = useRef<string | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  // Query to fetch unread count
  const { data: unreadCount = 0 } = useQuery<number>({
    queryKey: ['notifications', 'unreadCount'],
    queryFn: () => notificationService.getUnreadCount(),
    enabled: !!user,
    staleTime: 30 * 1000,
  });

  // Infinite Query to fetch paginated notifications
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isLoading,
    isFetchingNextPage,
  } = useInfiniteQuery<any>({
    queryKey: ['notifications', 'infinite'],
    queryFn: ({ pageParam = 1 }) => notificationService.getNotifications(pageParam as number),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const meta = lastPage?.meta;
      if (meta && meta.page < meta.totalPages) {
        return meta.page + 1;
      }
      return undefined;
    },
    enabled: !!user,
    staleTime: 30 * 1000,
  });

  // Flatten items across all pages
  const notifications = data?.pages.flatMap((page: any) => page?.items || []) || [];
  const hasMore = !!hasNextPage;

  // Mutation: Mark single notification as read
  const markAsReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['notifications', 'infinite'] });
      await queryClient.cancelQueries({ queryKey: ['notifications', 'unreadCount'] });

      const previousInfinite = queryClient.getQueryData(['notifications', 'infinite']);
      const previousCount = queryClient.getQueryData<number>(['notifications', 'unreadCount']) || 0;

      queryClient.setQueryData(['notifications', 'infinite'], (prev: any) => {
        if (!prev) return prev;
        return {
          ...prev,
          pages: prev.pages.map((page: any) => ({
            ...page,
            items: page.items.map((n: any) => (n.id === id ? { ...n, isRead: true } : n)),
          })),
        };
      });

      queryClient.setQueryData(['notifications', 'unreadCount'], Math.max(0, previousCount - 1));

      return { previousInfinite, previousCount };
    },
    onError: (err, id, context) => {
      if (context) {
        queryClient.setQueryData(['notifications', 'infinite'], context.previousInfinite);
        queryClient.setQueryData(['notifications', 'unreadCount'], context.previousCount);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', 'infinite'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unreadCount'] });
    },
  });

  // Mutation: Mark all notifications as read
  const markAllAsReadMutation = useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['notifications', 'infinite'] });
      await queryClient.cancelQueries({ queryKey: ['notifications', 'unreadCount'] });

      const previousInfinite = queryClient.getQueryData(['notifications', 'infinite']);
      const previousCount = queryClient.getQueryData<number>(['notifications', 'unreadCount']) || 0;

      queryClient.setQueryData(['notifications', 'infinite'], (prev: any) => {
        if (!prev) return prev;
        return {
          ...prev,
          pages: prev.pages.map((page: any) => ({
            ...page,
            items: page.items.map((n: any) => ({ ...n, isRead: true })),
          })),
        };
      });

      queryClient.setQueryData(['notifications', 'unreadCount'], 0);

      return { previousInfinite, previousCount };
    },
    onError: (err, _, context) => {
      if (context) {
        queryClient.setQueryData(['notifications', 'infinite'], context.previousInfinite);
        queryClient.setQueryData(['notifications', 'unreadCount'], context.previousCount);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', 'infinite'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unreadCount'] });
    },
  });

  // Mutation: Delete all notifications
  const deleteAllMutation = useMutation({
    mutationFn: () => notificationService.deleteAll(),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ['notifications', 'infinite'] });

      const previousInfinite = queryClient.getQueryData(['notifications', 'infinite']);

      queryClient.setQueryData(['notifications', 'infinite'], (prev: any) => {
        if (!prev) return prev;
        return {
          ...prev,
          pages: prev.pages.map((page: any) => ({
            ...page,
            items: page.items.filter((n: any) => !n.isRead),
          })),
        };
      });

      return { previousInfinite };
    },
    onError: (err, _, context) => {
      if (context) {
        queryClient.setQueryData(['notifications', 'infinite'], context.previousInfinite);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', 'infinite'] });
    },
  });

  const refreshUserRef = useRef(refreshUser);
  useEffect(() => { refreshUserRef.current = refreshUser; }, [refreshUser]);

  // Connect SSE for real-time push events
  const connectSSE = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    const currentToken = tokenRef.current;
    if (!currentToken) return;

    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    const baseUrl = apiBase.includes('/api/v1') ? apiBase : `${apiBase}/api/v1`;
    const sseUrl = `${baseUrl}/sync/live?token=${currentToken}`;

    const eventSource = new EventSource(sseUrl);
    eventSourceRef.current = eventSource;

    eventSource.onmessage = async (event) => {
      try {
        const newNotification = JSON.parse(event.data);

        if (
          newNotification.type === 'SYNC_LAYOUT' ||
          newNotification.type === 'TIER_UPGRADE' ||
          newNotification.type === 'TIER_DOWNGRADE'
        ) {
          console.log(`🔔 [useNotifications] Sync layout event: ${newNotification.type}. Refreshing user & cache...`);
          await refreshUserRef.current();
          queryClient.invalidateQueries();
        }

        // Dynamically append the new notification into infinite query cache
        queryClient.setQueryData(['notifications', 'infinite'], (prev: any) => {
          if (!prev) return prev;
          const pages = [...prev.pages];
          if (pages.length > 0) {
            pages[0] = {
              ...pages[0],
              items: [newNotification, ...pages[0].items],
            };
          }
          return {
            ...prev,
            pages,
          };
        });

        // Increment unread count in cache
        queryClient.setQueryData(['notifications', 'unreadCount'], (prev: number | undefined) => (prev || 0) + 1);

        toast(newNotification.title || 'Thông báo mới', {
          description: newNotification.message,
          duration: 5000,
          action: newNotification.data?.linkUrl ? {
            label: 'Xem ngay',
            onClick: () => {
              window.location.href = newNotification.data.linkUrl;
            },
          } : undefined,
        });
      } catch (error) {
        console.error('Lỗi phân tích dữ liệu SSE:', error);
      }
    };

    eventSource.onerror = async (error) => {
      console.error('Lỗi kết nối EventSource, thử refresh token sau 2 giây:', error);
      eventSource.close();
      eventSourceRef.current = null;

      setTimeout(async () => {
        try {
          const refreshResult = await notificationService.refresh();
          if (refreshResult.success && refreshResult.data?.accessToken) {
            console.log('🔄 [useNotifications] Token refreshed, reconnecting SSE...');
            tokenRef.current = refreshResult.data.accessToken;
            connectSSE();
          } else {
            console.warn('❌ [useNotifications] Token refresh thất bại, không reconnect SSE.');
          }
        } catch (err) {
          console.error('❌ [useNotifications] Lỗi khi refresh token SSE:', err);
        }
      }, 2000);
    };
  }, [queryClient]);

  // Main listener for user login/logout to manage connection
  useEffect(() => {
    if (!user) {
      tokenRef.current = null;
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      // Clear cache on logout
      queryClient.setQueryData(['notifications', 'infinite'], null);
      queryClient.setQueryData(['notifications', 'unreadCount'], 0);
      return;
    }

    const currentToken = notificationService.getAccessToken();
    tokenRef.current = currentToken;

    // Refetch/Initialize cache data on login
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    connectSSE();

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [user, queryClient, connectSSE]);

  return {
    notifications,
    unreadCount,
    isLoading: isLoading || isFetchingNextPage,
    hasMore,
    fetchNotifications: () => {}, // Handled by useInfiniteQuery internally
    fetchNextPage,
    markAsRead: (id: string) => markAsReadMutation.mutate(id),
    markAllAsRead: () => markAllAsReadMutation.mutate(),
    deleteAll: () => deleteAllMutation.mutate(),
    refreshUnreadCount: () => queryClient.invalidateQueries({ queryKey: ['notifications', 'unreadCount'] }),
  };
};
