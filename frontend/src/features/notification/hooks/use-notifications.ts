import { useEffect, useRef } from 'react';
import { notificationService } from '../api/notification.service';
import { useAuth } from '@/features/auth/hooks';
import { toast } from 'sonner';
import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// Shared global SSE connection state (Singleton pattern)
let sharedEventSource: EventSource | null = null;
let sharedToken: string | null = null;
let activeHookCount = 0;
let connectAttempt = 0;
let globalRefreshUser: (() => Promise<void>) | null = null;
let globalQueryClient: any = null;

function isTokenExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    const exp = payload.exp;
    if (!exp) return false;
    return (Date.now() / 1000) >= (exp - 10);
  } catch (e) {
    return true;
  }
}

async function connectSharedSSE(token: string, queryClient: any) {
  // If a connection exists or is being opened for this token, do nothing
  if (sharedToken === token) {
    return;
  }

  // Close old connection if token changed
  if (sharedEventSource) {
    console.log('🔄 [useNotifications] Closing old EventSource connection');
    sharedEventSource.close();
    sharedEventSource = null;
  }

  sharedToken = token;
  const apiBase = typeof window === 'undefined' ? (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001') : '';
  const baseUrl = apiBase.includes('/api/v1') ? apiBase : `${apiBase}/api/v1`;

  // Logout, a new token or a newer call may happen while the ticket is on its way: only the latest attempt connects.
  const attempt = ++connectAttempt;
  const ticket = await notificationService.getStreamTicket();
  if (attempt !== connectAttempt) return;
  if (!ticket) {
    sharedToken = null;
    scheduleReconnect(queryClient);
    return;
  }
  const sseUrl = `${baseUrl}/sync/live?ticket=${encodeURIComponent(ticket)}`;

  console.log('📡 [useNotifications] Creating new single EventSource connection');
  const eventSource = new EventSource(sseUrl);
  sharedEventSource = eventSource;

  eventSource.onopen = () => {
    reconnectDelay = 2000;
  };

  eventSource.onmessage = async (event) => {
    try {
      const newNotification = JSON.parse(event.data);
      console.log('🔔 [useNotifications] Received real-time notification:', newNotification.id);

      // Invalidate queries to fetch fresh notification list & unread count with correct DB IDs
      if (globalQueryClient) {
        globalQueryClient.invalidateQueries({ queryKey: ['notifications'] });
      }

      if (
        newNotification.type === 'SYNC_LAYOUT' ||
        newNotification.type === 'TIER_UPGRADE' ||
        newNotification.type === 'TIER_DOWNGRADE'
      ) {
        console.log(`🔔 [useNotifications] Sync layout event: ${newNotification.type}`);
        if (globalRefreshUser) {
          await globalRefreshUser();
        }
        if (globalQueryClient) {
          globalQueryClient.invalidateQueries();
        }
      }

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
    console.warn('⚠️ [useNotifications] EventSource connection error. Reconnecting...', error);
    eventSource.close();
    
    // Only clean up if it's the current active instance
    if (sharedEventSource !== eventSource) return;
    sharedEventSource = null;
    sharedToken = null;
    scheduleReconnect(queryClient);
  };
}

let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
let reconnectDelay = 2000;

function scheduleReconnect(queryClient: any) {
  clearTimeout(reconnectTimer);
  reconnectTimer = setTimeout(async () => {
      if (activeHookCount <= 0) return;

      let currentToken = notificationService.getAccessToken();
      if (!currentToken) return;

      try {
        if (isTokenExpired(currentToken)) {
          console.log('🔄 [useNotifications] Token expired, refreshing before reconnect...');
          const refreshResult = await notificationService.refresh();
          if (refreshResult.success && refreshResult.data?.accessToken) {
            currentToken = refreshResult.data.accessToken;
          } else {
            console.warn('❌ [useNotifications] Failed to refresh token for SSE reconnection');
            return;
          }
        }

        console.log('🔄 [useNotifications] Reconnecting SSE...');
        connectSharedSSE(currentToken, queryClient);
      } catch (err) {
        console.error('❌ [useNotifications] Reconnect error:', err);
      }
  }, reconnectDelay);
  reconnectDelay = Math.min(reconnectDelay * 2, 60_000);
}

function disconnectSharedSSE() {
  connectAttempt++;
  clearTimeout(reconnectTimer);
  sharedToken = null;
  if (sharedEventSource) {
    console.log('🔌 [useNotifications] Closing shared EventSource connection');
    sharedEventSource.close();
    sharedEventSource = null;
  }
}

// Global token changed listener to automatically reconnect / disconnect SSE
if (typeof window !== 'undefined') {
  window.addEventListener('auth-token-changed', (event: any) => {
    const newToken = event.detail;
    console.log('🔑 [useNotifications] Auth token changed event received');
    if (newToken) {
      if (activeHookCount > 0 && globalQueryClient) {
        connectSharedSSE(newToken, globalQueryClient);
      }
    } else {
      disconnectSharedSSE();
    }
  });
}

export const useNotifications = () => {
  const { user, refreshUser } = useAuth();
  const queryClient = useQueryClient();

  // Keep global references updated with the latest hook instances
  useEffect(() => {
    globalRefreshUser = refreshUser;
    globalQueryClient = queryClient;
  });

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

  // Connect / disconnect SSE connection managed by hook lifecycles
  useEffect(() => {
    if (!user) {
      disconnectSharedSSE();
      // Clear cache on logout
      queryClient.setQueryData(['notifications', 'infinite'], null);
      queryClient.setQueryData(['notifications', 'unreadCount'], 0);
      return;
    }

    activeHookCount++;
    const currentToken = notificationService.getAccessToken();
    if (currentToken) {
      connectSharedSSE(currentToken, queryClient);
    }

    // Refetch/Initialize cache data when logged in
    queryClient.invalidateQueries({ queryKey: ['notifications'] });

    return () => {
      activeHookCount--;
      // Wait a short moment before closing connection to handle route changes / component transitions
      setTimeout(() => {
        if (activeHookCount <= 0) {
          disconnectSharedSSE();
        }
      }, 100);
    };
  }, [user, queryClient]);

  return {
    notifications,
    unreadCount,
    isLoading: isLoading || isFetchingNextPage,
    isFetchingNextPage,
    hasMore,
    fetchNotifications: () => {}, // Handled by useInfiniteQuery internally
    fetchNextPage,
    markAsRead: (id: string) => markAsReadMutation.mutate(id),
    markAllAsRead: () => markAllAsReadMutation.mutate(),
    deleteAll: () => deleteAllMutation.mutate(),
    refreshUnreadCount: () => queryClient.invalidateQueries({ queryKey: ['notifications', 'unreadCount'] }),
  };
};
