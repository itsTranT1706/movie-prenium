'use client';

import React from 'react';
import { NotificationItem } from '@/features/notification/components/NotificationItem';
import { Notification } from '@/features/notification/api/notification.service';
import { Loader2, Clapperboard, Trash2, CheckCheck, X } from 'lucide-react';

interface MobileNotificationProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  hasMore: boolean;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onDeleteAll: () => void;
  onFetchMore: () => void;
}

export const MobileNotification: React.FC<MobileNotificationProps> = ({
  isOpen,
  onClose,
  notifications,
  unreadCount,
  isLoading,
  hasMore,
  onMarkAsRead,
  onMarkAllAsRead,
  onDeleteAll,
  onFetchMore,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      {/* Tap outside area to close */}
      <div className="absolute inset-0 cursor-default" onClick={onClose} />

      {/* Floating Card Modal Container */}
      <div className="relative w-full max-w-md bg-zinc-950/70 backdrop-blur-2xl border border-white/15 shadow-[0_24px_64px_rgba(0,0,0,0.95),inset_0_1px_1px_rgba(255,255,255,0.15)] ring-1 ring-inset ring-white/5 overflow-hidden flex flex-col max-h-[75vh] rounded-2xl animate-in slide-in-from-bottom-8 duration-300">
        
        {/* Header */}
        <div className="px-4 py-4 border-b border-white/10 bg-white/5 flex items-center justify-between sticky top-0 z-10 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-black text-white uppercase tracking-[0.2em] font-bebas">
              Thông báo
            </h3>
            {unreadCount > 0 && (
              <span className="bg-red-600 text-white text-[9px] px-1.5 py-0.5 font-bold rounded-full leading-none">
                {unreadCount}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {unreadCount > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onMarkAllAsRead();
                }}
                className="group flex items-center gap-1 text-[10px] font-bold text-zinc-500 hover:text-white transition-all uppercase tracking-wider"
                title="Đánh dấu tất cả đã đọc"
              >
                <CheckCheck className="w-3.5 h-3.5 text-zinc-600 group-hover:text-green-500 transition-colors" />
                <span className="hidden sm:inline">Đã đọc</span>
              </button>
            )}

            {notifications.length > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm('Bro có chắc chắn muốn dọn sạch tất cả thông báo không?')) {
                    onDeleteAll();
                  }
                }}
                className="group flex items-center gap-1 text-[10px] font-bold text-zinc-500 hover:text-red-500 transition-all uppercase tracking-wider"
                title="Xóa tất cả thông báo"
              >
                <Trash2 className="w-3.5 h-3.5 text-zinc-600 group-hover:text-red-500 transition-colors" />
                <span className="hidden sm:inline">Don dẹp</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1 text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-full transition-all"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* List of Notification Items */}
        <div className="overflow-y-auto flex-1 bg-transparent scrollbar-hide">
          {notifications.length > 0 ? (
            <div className="flex flex-col">
              <div className="divide-y divide-white/5" onClick={() => {
                // Keep modal open unless they clicked outside, but close on tap for better feel if they want
              }}>
                {notifications.map((notification) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    onClick={(id) => {
                      onMarkAsRead(id);
                      onClose(); // Automatically close after choosing a notification to direct them to watch
                    }}
                  />
                ))}
              </div>
              
              {hasMore && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onFetchMore();
                  }}
                  className="w-full py-4 text-[10px] font-black text-zinc-500 hover:text-white hover:bg-white/5 transition-all border-t border-white/5 uppercase tracking-[0.15em]"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                  ) : (
                    'Xem thêm thông báo'
                  )}
                </button>
              )}
            </div>
          ) : (
            <div className="py-20 text-center flex flex-col items-center gap-4 bg-transparent">
              <div className="w-14 h-14 rounded-full bg-zinc-900/50 flex items-center justify-center border border-white/5">
                <Clapperboard className="w-7 h-7 text-zinc-600" strokeWidth={1.5} />
              </div>
              <div className="space-y-1 px-6">
                <p className="text-zinc-400 text-xs font-bold uppercase tracking-wider">Chưa có thông báo nào</p>
                <p className="text-zinc-600 text-[11px] leading-relaxed">Hãy chọn một bộ phim hay để thưởng thức trong lúc chờ đợi nhé!</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
