import React, { useState, useRef, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { useNotifications } from '../hooks/use-notifications';
import { NotificationDropdown } from './NotificationDropdown';
import { useAuth } from '@/features/auth/hooks';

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

  if (!user) return null;

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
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
        />
      )}
    </div>
  );
};
