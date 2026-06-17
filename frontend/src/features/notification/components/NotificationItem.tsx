import React, { useState, useEffect } from 'react';
import { MessagesSquare, Bell, Info, AlertTriangle, Megaphone, ThumbsUp, Play, X } from 'lucide-react';
import { Notification } from '../api/notification.service';
import { useRouter } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import { optimizeImageUrl } from '@/shared/lib/utils/image-utils';
interface NotificationItemProps {
  notification: Notification;
  onClick: (id: string) => void;
}

export const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  onClick,
}) => {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (isModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isModalOpen]);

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
      case 'EPISODE_RELEASE':
        return {
          icon: <Play className="w-5 h-5 text-[#e50914]" strokeWidth={2} fill="currentColor" />,
          accentColor: 'bg-[#e50914]',
        };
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
      case 'WATCH_REMINDER':
        return {
          icon: <Play className="w-5 h-5 text-amber-400" strokeWidth={2} fill="currentColor" />,
          accentColor: 'bg-amber-500',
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
      className={`px-4 py-4 transition-all cursor-pointer group/item relative border-b border-white/5 hover:bg-white/5 rounded-none ${
        !notification.isRead ? 'bg-white/[0.04]' : 'bg-transparent'
      }`}
      onClick={handleItemClick}
    >
      <div className="flex gap-4 items-start">
        {/* Sleek, Premium Icon Box or Movie Poster */}
        {notification.data?.iconUrl || notification.data?.imageUrl ? (
          <div className="flex-shrink-0 w-11 h-11 relative overflow-hidden rounded bg-zinc-900 border border-white/5 shadow-md flex items-center justify-center">
            {/* Soft accent glow bar behind icon for unread items */}
            {!notification.isRead && (
              <div className={`absolute inset-y-0 left-0 w-1 z-10 ${iconConfig.accentColor}`} />
            )}
            <img
              src={optimizeImageUrl(notification.data.iconUrl || notification.data.imageUrl)}
              alt={notification.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
        ) : notification.data?.posterUrl ? (
          <div className="flex-shrink-0 w-11 h-[60px] relative overflow-hidden rounded bg-zinc-900 border border-white/5 shadow-md flex items-center justify-center">
            {/* Soft accent glow bar behind poster for unread items */}
            {!notification.isRead && (
              <div className={`absolute inset-y-0 left-0 w-1 z-10 ${iconConfig.accentColor}`} />
            )}
            <img
              src={optimizeImageUrl(notification.data.posterUrl)}
              alt={notification.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                // Fallback: hide the image and let parent handle layout or just render generic icon
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
        ) : (
          <div className="flex-shrink-0 w-11 h-11 bg-zinc-900/80 flex items-center justify-center shadow-inner relative overflow-hidden group-hover/item:bg-zinc-800 transition-colors">
            <div className={`absolute top-0 left-0 w-1 h-full transition-colors ${!notification.isRead ? iconConfig.accentColor : 'bg-zinc-700 group-hover/item:bg-zinc-500'}`} />
            {iconConfig.icon}
          </div>
        )}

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
            <p className="text-[13px] text-gray-400 leading-relaxed line-clamp-2">
              {notification.message}
            </p>
            {isLongMessage && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsModalOpen(true);
                  if (!notification.isRead) {
                    onClick(notification.id); // Mark as read when opening modal
                  }
                }}
                className="text-[11px] font-semibold text-zinc-500 hover:text-white mt-1.5 transition-colors uppercase tracking-wider"
              >
                Xem thêm
              </button>
            )}
          </div>
        </div>

        {/* Angular Unread Indicator */}
        {!notification.isRead && (
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-red-600" />
        )}
      </div>

      {/* Editorial Cinema/Fashion Magazine Detail Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] overflow-y-auto flex items-start md:items-center justify-center p-4 md:p-8 cursor-default"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 15, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 350, damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className={`relative bg-[#0d0d0d] border border-zinc-800 text-white w-full flex flex-col md:flex-row overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.95)] rounded-none my-auto transition-all duration-300 ${
                (notification.data?.posterUrl || notification.data?.imageUrl || notification.data?.iconUrl) ? 'max-w-3xl' : 'max-w-xl'
              }`}
            >
              {/* Soft decorative accent top glow bar */}
              <div className="absolute top-0 inset-x-0 h-[2px] bg-[#e50914] z-20" />

              {/* Poster Cover Column */}
              {(notification.data?.posterUrl || notification.data?.imageUrl || notification.data?.iconUrl) && (
                <div className="relative w-full md:w-[260px] shrink-0 aspect-[2/3] md:aspect-auto border-b md:border-b-0 md:border-r border-zinc-800 bg-zinc-950 overflow-hidden flex items-center justify-center">
                  <img
                    src={optimizeImageUrl(notification.data.posterUrl || notification.data.imageUrl || notification.data.iconUrl || '')}
                    alt={notification.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Text Editorial Column */}
              <div className="flex-1 p-6 md:p-8 flex flex-col justify-between relative bg-[#090909]">
                {/* Visual Watermark Text Background */}
                <div className="absolute bottom-6 right-6 pointer-events-none select-none text-[5rem] md:text-[6rem] font-black tracking-widest text-zinc-950 font-serif opacity-20 z-0 leading-none">
                  PHE
                </div>

                <div className="z-10 relative">
                  {/* Category Category Header */}
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-[#e50914] text-[10px] font-black tracking-[0.3em] uppercase">
                      {notification.type === 'EPISODE_RELEASE'
                        ? 'TẬP MỚI PHÁT HÀNH'
                        : notification.type === 'WATCH_REMINDER'
                        ? 'NHẮC NHỞ XEM PHIM'
                        : 'THÔNG BÁO HỆ THỐNG'}
                    </span>
                    <button
                      onClick={() => setIsModalOpen(false)}
                      className="text-zinc-500 hover:text-white transition-colors p-1"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Editorial Main Title */}
                  <h2 className="text-2xl md:text-3.5xl font-black tracking-tight uppercase leading-tight mb-4 font-sans text-white border-b border-white/5 pb-4">
                    {notification.title}
                  </h2>

                  {/* Metadata Bar */}
                  <div className="flex items-center gap-4 text-zinc-500 text-[11px] tracking-widest uppercase mb-6 font-semibold">
                    <span>PHÁT HÀNH: {time}</span>
                  </div>

                  {/* Message body */}
                  <div className="text-zinc-300 text-sm md:text-base leading-relaxed font-sans select-text">
                    <p className="text-zinc-300 leading-relaxed whitespace-pre-line">{notification.message}</p>
                  </div>
                </div>

                {/* Editorial Footer / Actions */}
                <div className="mt-10 pt-6 border-t border-white/5 flex flex-wrap gap-4 items-center justify-between z-10 relative">
                  <span className="text-[10px] text-zinc-600 tracking-[0.2em] uppercase font-bold">
                    © PHEPHIM. ALL RIGHTS RESERVED.
                  </span>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setIsModalOpen(false)}
                      className="border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-500 px-6 py-2.5 text-[11px] font-black tracking-widest uppercase transition-all duration-300 rounded-none bg-transparent cursor-pointer"
                    >
                      ĐÓNG TRANG
                    </button>

                    {notification.data?.linkUrl && (
                      <button
                        onClick={() => {
                          setIsModalOpen(false);
                          router.push(notification.data.linkUrl);
                        }}
                        className="bg-white hover:bg-zinc-200 text-black px-6 py-2.5 text-[11px] font-black tracking-widest uppercase transition-all duration-300 rounded-none flex items-center gap-2 cursor-pointer shadow-lg"
                      >
                        <Play className="w-4 h-4 fill-current" />
                        XEM NGAY
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
