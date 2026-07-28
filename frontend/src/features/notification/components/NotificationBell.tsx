import React, { useState, useRef, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { useNotifications } from '../hooks/use-notifications';
import { NotificationDropdown } from './NotificationDropdown';
import { useAuth } from '@/features/auth/hooks';
import { PhePhimTooltip } from '@/shared/components/ui';

export const NotificationBell: React.FC = () => {
  const { user } = useAuth();
  const {
    notifications,
    unreadCount,
    isLoading,
    hasMore,
    fetchNextPage,
    markAsRead,
    markAllAsRead,
    deleteAll,
  } = useNotifications();
  
  const [isOpen, setIsOpen] = useState(false);
  const [showReminder, setShowReminder] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Show reminder tooltip on first session load if there are unread notifications
  useEffect(() => {
    if (unreadCount > 0 && !isOpen) {
      const hasSeen = sessionStorage.getItem('seen_notification_reminder');
      if (!hasSeen) {
        setShowReminder(true);
        sessionStorage.setItem('seen_notification_reminder', 'true');

        const timer = setTimeout(() => {
          setShowReminder(false);
        }, 60000); // 1 minute (60 seconds)

        return () => clearTimeout(timer);
      }
    } else if (isOpen) {
      setShowReminder(false);
    }
  }, [unreadCount, isOpen]);

  // Update document title with unread count
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const updateTitle = () => {
      const currentTitle = document.title;
      const titleWithoutCount = currentTitle.replace(/^\(\d+\)\s*/, '');
      
      if (unreadCount > 0) {
        const newTitle = `(${unreadCount}) ${titleWithoutCount}`;
        if (currentTitle !== newTitle) {
          document.title = newTitle;
        }
      } else if (currentTitle !== titleWithoutCount) {
        document.title = titleWithoutCount;
      }
    };

    updateTitle();

    const titleElement = document.querySelector('title');
    if (!titleElement) return;

    const observer = new MutationObserver(() => {
      updateTitle();
    });

    observer.observe(titleElement, { childList: true });

    return () => observer.disconnect();
  }, [unreadCount]);

  if (!user) return null;

  return (
    <div className="relative" ref={containerRef}>
      <PhePhimTooltip
        text="Bạn có thông báo mới chưa đọc! 🔔"
        forceShow={showReminder}
        position="bottom"
        align="right"
        widthClass="w-48"
      >
        <button
          onClick={() => {
            setIsOpen(!isOpen);
            setShowReminder(false);
          }}
          className="p-2 text-gray-400 hover:text-white transition-all relative group outline-none"
          aria-label="Notifications"
        >
          <Bell className={`w-5 h-5 transition-all ${isOpen ? 'text-white' : ''}`} />
          
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[16px] h-[16px] bg-red-600 text-white text-[10px] font-bold flex items-center justify-center border border-black px-0.5 rounded-none">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </PhePhimTooltip>

      {isOpen && (
        <NotificationDropdown
          notifications={notifications}
          unreadCount={unreadCount}
          isLoading={isLoading}
          hasMore={hasMore}
          onMarkAsRead={markAsRead}
          onMarkAllAsRead={markAllAsRead}
          onDeleteAll={deleteAll}
          onFetchMore={fetchNextPage}
          onClose={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};
