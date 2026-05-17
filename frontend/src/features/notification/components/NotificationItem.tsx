import React, { useState } from 'react';
import { MessagesSquare, Bell, Info, AlertTriangle, Megaphone, ThumbsUp } from 'lucide-react';
import { Notification } from '../api/notification.service';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';

interface NotificationItemProps {
  notification: Notification;
  onClick: (id: string) => void;
}

export const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  onClick,
}) => {
  const router = useRouter();
  const [isExpanded, setIsExpanded] = useState(false);

  const handleItemClick = () => {
    // 1. Mark as read (backend call via prop)
    onClick(notification.id);

    // 2. Navigate to content if link exists in data
    const linkUrl = notification.data?.linkUrl;
    if (linkUrl) {
      router.push(linkUrl);
    }
  };

  const time = formatDistanceToNow(new Date(notification.createdAt), {
    addSuffix: true,
    locale: vi,
  });

  const getIconConfig = () => {
    switch (notification.type) {
      case 'COMMENT_REPLY':
        return {
          icon: <MessagesSquare className="w-5 h-5 text-blue-400" strokeWidth={1.5} />,
          accentColor: 'bg-blue-500',
        };
      case 'COMMENT_UPVOTE':
        return {
          icon: <ThumbsUp className="w-5 h-5 text-emerald-400" strokeWidth={1.5} />,
          accentColor: 'bg-emerald-500',
        };
      case 'SYSTEM':
        return {
          icon: <Info className="w-5 h-5 text-sky-400" strokeWidth={1.5} />,
          accentColor: 'bg-sky-500',
        };
      case 'ANNOUNCEMENT':
        return {
          icon: <Megaphone className="w-5 h-5 text-amber-400" strokeWidth={1.5} />,
          accentColor: 'bg-amber-500',
        };
      case 'ALERT':
        return {
          icon: <AlertTriangle className="w-5 h-5 text-red-500" strokeWidth={1.5} />,
          accentColor: 'bg-red-600',
        };
      default:
        return {
          icon: <Bell className="w-5 h-5 text-[#e50914]" strokeWidth={1.5} />,
          accentColor: 'bg-[#e50914]',
        };
    }
  };

  const iconConfig = getIconConfig();
  const isLongMessage = notification.message.length > 80;

  return (
    <div
      className={`px-4 py-4 transition-all cursor-pointer group/item relative border-b border-white/5 hover:bg-[#1a1a1a] rounded-none ${
        !notification.isRead ? 'bg-[#0f0f0f]' : 'bg-black'
      }`}
      onClick={handleItemClick}
    >
      <div className="flex gap-4 items-start">
        {/* Sleek, Premium Icon Box */}
        <div className="flex-shrink-0 w-11 h-11 bg-zinc-900/80 flex items-center justify-center shadow-inner relative overflow-hidden group-hover/item:bg-zinc-800 transition-colors">
          <div className={`absolute top-0 left-0 w-1 h-full transition-colors ${!notification.isRead ? iconConfig.accentColor : 'bg-zinc-700 group-hover/item:bg-zinc-500'}`} />
          {iconConfig.icon}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <h4
              className={`text-sm font-semibold truncate ${
                !notification.isRead ? 'text-white' : 'text-gray-400'
              }`}
            >
              {notification.title}
            </h4>
            <span className="text-[10px] text-gray-500 font-medium whitespace-nowrap ml-2">
              {time}
            </span>
          </div>
          
          <div className="mt-1">
            <p className={`text-[13px] text-gray-400 leading-relaxed ${isExpanded ? '' : 'line-clamp-2'}`}>
              {notification.message}
            </p>
            {isLongMessage && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsExpanded(!isExpanded);
                  if (!notification.isRead) {
                    onClick(notification.id); // Mark as read when expanding
                  }
                }}
                className="text-[11px] font-semibold text-zinc-500 hover:text-white mt-1.5 transition-colors uppercase tracking-wider"
              >
                {isExpanded ? 'Thu gọn' : 'Xem thêm'}
              </button>
            )}
          </div>
        </div>

        {/* Angular Unread Indicator */}
        {!notification.isRead && (
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-red-600" />
        )}
      </div>
    </div>
  );
};
