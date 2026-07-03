import React from 'react';
import { NotificationItem } from './NotificationItem';
import { Notification } from '../api/notification.service';
import { Loader2, Clapperboard, Trash2, CheckCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface NotificationDropdownProps {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  hasMore: boolean;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onDeleteAll: () => void;
  onFetchMore: () => void;
  onClose?: () => void;
}

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({
  notifications,
  unreadCount,
  isLoading,
  hasMore,
  onMarkAsRead,
  onMarkAllAsRead,
  onDeleteAll,
  onFetchMore,
  onClose,
}) => {
  const router = useRouter();
  const displayedNotifications = notifications.slice(0, 3);

  return (
    <div className="absolute top-full right-0 mt-2 w-80 sm:w-[400px] z-50 animate-in fade-in slide-in-from-top-1 duration-200">
      <div className="bg-black border border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col max-h-[480px] rounded-none">
        
        {/* Header */}
        <div className="px-4 py-4 border-b border-white/10 bg-[#0a0a0a] flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <h3 className="text-[11px] font-black text-white uppercase tracking-[0.2em]">
              Thông báo
            </h3>
            {unreadCount > 0 && (
              <div className="bg-red-600 text-white text-[9px] px-1.5 py-0.5 font-bold leading-none">
                {unreadCount}
              </div>
            )}
          </div>
          <div className="flex items-center gap-4">
            {unreadCount > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onMarkAllAsRead();
                }}
                className="group flex items-center gap-1.5 text-[10px] font-bold text-zinc-500 hover:text-white transition-all uppercase tracking-wider"
                title="Đánh dấu tất cả đã đọc"
              >
                <CheckCheck className="w-3 h-3 text-zinc-600 group-hover:text-green-500 transition-colors" />
                <span>Đã đọc</span>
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
                className="group flex items-center gap-1.5 text-[10px] font-bold text-zinc-500 hover:text-red-500 transition-all uppercase tracking-wider"
                title="Xóa tất cả thông báo"
              >
                <Trash2 className="w-3 h-3 text-zinc-600 group-hover:text-red-500 transition-colors" />
                <span>Dọn dẹp</span>
              </button>
            )}
          </div>
        </div>

        {/* List with Premium Scrollbar */}
        <div className="overflow-y-auto flex-1 bg-black scrollbar-hide hover:scrollbar-default">
          <style dangerouslySetInnerHTML={{ __html: `
            .scrollbar-hide::-webkit-scrollbar { width: 3px; }
            .scrollbar-hide::-webkit-scrollbar-track { background: transparent; }
            .scrollbar-hide::-webkit-scrollbar-thumb { background: #222; border-radius: 10px; }
            .scrollbar-hide::-webkit-scrollbar-thumb:hover { background: #444; }
          `}} />
          
          {displayedNotifications.length > 0 ? (
            <div className="divide-y divide-white/5">
              {displayedNotifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onClick={onMarkAsRead}
                />
              ))}
            </div>
          ) : (
            <div className="py-24 text-center flex flex-col items-center gap-4 bg-black">
              <div className="w-16 h-16 rounded-full bg-zinc-900/50 flex items-center justify-center border border-white/5">
                <Clapperboard className="w-8 h-8 text-zinc-600" strokeWidth={1.5} />
              </div>
              <div className="space-y-1.5 px-6">
                <p className="text-zinc-400 text-[13px] font-semibold">Chưa có thông báo nào</p>
                <p className="text-zinc-600 text-[11px] leading-relaxed">Hãy chọn một bộ phim hay để thưởng thức trong lúc chờ đợi nhé!</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer (Fixed/Sticky at the bottom) */}
        {notifications.length > 0 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              router.push('/profile?tab=notifications');
              if (onClose) onClose();
            }}
            className="w-full py-4 text-[10px] font-black text-zinc-500 hover:text-white hover:bg-white/5 transition-all border-t border-white/5 uppercase tracking-[0.15em] text-center bg-[#0a0a0a] shrink-0"
          >
            Xem thêm thông báo
          </button>
        )}
      </div>
    </div>
  );
};
