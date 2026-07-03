'use client';

import React from 'react';
import { useNotifications } from '@/features/notification/hooks/use-notifications';
import { NotificationItem } from '@/features/notification/components/NotificationItem';
import { Bell, Film, Loader2, CheckCheck, Trash2 } from 'lucide-react';

export const NotificationsSection: React.FC = () => {
  const {
    notifications,
    unreadCount,
    isLoading,
    hasMore,
    fetchNextPage,
    isFetchingNextPage,
    markAsRead,
    markAllAsRead,
    deleteAll,
  } = useNotifications();

  const emptyState = (
    <div className="relative overflow-hidden w-full flex items-center justify-center min-h-[400px]">
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.02] pointer-events-none select-none overflow-hidden">
        <Film className="w-[320px] h-[320px] rotate-12" />
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center py-24 px-8 text-center">
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-red-500/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="relative flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-red-600/10 to-transparent border border-red-500/20 shadow-[0_0_30px_rgba(239,68,68,0.1)]">
            <Bell className="w-10 h-10 text-red-500" />
          </div>
        </div>

        <h3 className="text-2xl md:text-3xl font-black text-white mb-4 tracking-tighter uppercase font-archivo">
          Không có thông báo mới
        </h3>
        <p className="text-zinc-500 text-base md:text-lg max-w-md leading-relaxed font-medium">
          Hộp thư của bạn sạch sẽ rồi ní ơi!
        </p>
      </div>
    </div>
  );

  return (
    <div className="py-2">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h2 className="text-xl md:text-2xl font-bold text-white flex items-center gap-3">
          Thông báo của bạn
          {unreadCount > 0 && (
            <span className="bg-red-600 text-white text-xs px-2.5 py-0.5 font-black uppercase tracking-wider rounded-none">
              {unreadCount} chưa đọc
            </span>
          )}
        </h2>

        {notifications.length > 0 && (
          <div className="flex items-center gap-4">
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="group flex items-center gap-1.5 text-xs font-bold text-zinc-500 hover:text-white transition-all uppercase tracking-wider"
              >
                <CheckCheck className="w-4 h-4 text-zinc-600 group-hover:text-green-500 transition-colors" />
                <span>Đọc tất cả</span>
              </button>
            )}
            <button
              onClick={() => {
                if (confirm('Bro có chắc chắn muốn dọn sạch tất cả thông báo không?')) {
                  deleteAll();
                }
              }}
              className="group flex items-center gap-1.5 text-xs font-bold text-zinc-500 hover:text-red-500 transition-all uppercase tracking-wider"
            >
              <Trash2 className="w-4 h-4 text-zinc-600 group-hover:text-red-500 transition-colors" />
              <span>Dọn dẹp tất cả</span>
            </button>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 bg-white/5 rounded-none animate-pulse" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="py-12">{emptyState}</div>
      ) : (
        <div className="border border-white/10 bg-black/30 divide-y divide-white/5">
          {notifications.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              onClick={markAsRead}
            />
          ))}

          {hasMore && (
            <button
              onClick={() => {
                fetchNextPage();
              }}
              className="w-full py-4 text-xs font-black text-zinc-500 hover:text-white hover:bg-white/5 transition-all border-t border-white/5 uppercase tracking-[0.15em] flex items-center justify-center gap-2"
              disabled={isFetchingNextPage}
            >
              {isFetchingNextPage ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang tải...</span>
                </>
              ) : (
                'Tải thêm thông báo'
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
