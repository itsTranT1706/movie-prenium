'use client';
 
import React from 'react';
import { 
  Play, 
  Heart, 
  Clock, 
  Settings,
  ListVideo,
  Bell
} from 'lucide-react';
import { useNotifications } from '@/features/notification/hooks/use-notifications';

export type ProfileTab = 'continue-watching' | 'favorites' | 'settings' | 'watchlists' | 'notifications';
 
interface NavigationItem {
  id: ProfileTab;
  label: string;
  icon: React.ReactNode;
}
 
const navigationItems: NavigationItem[] = [
  {
    id: 'continue-watching',
    label: 'Đang xem',
    icon: <Play className="w-4 h-4" />,
  },
  {
    id: 'favorites',
    label: 'Yêu thích',
    icon: <Heart className="w-4 h-4" />,
  },
  {
    id: 'watchlists',
    label: 'Danh sách phim',
    icon: <ListVideo className="w-4 h-4" />,
  },
  {
    id: 'notifications',
    label: 'Thông báo',
    icon: <Bell className="w-4 h-4" />,
  },
  {
    id: 'settings',
    label: 'Cài đặt',
    icon: <Settings className="w-4 h-4" />,
  },
];

interface ProfileTabsProps {
  activeTab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
}

export const ProfileTabs: React.FC<ProfileTabsProps> = ({
  activeTab,
  onTabChange,
}) => {
  const { unreadCount } = useNotifications();

  return (
    <div className="flex items-center gap-4 md:gap-8 px-2 border-b border-white/5 overflow-x-auto scrollbar-hide whitespace-nowrap">
      {navigationItems.map((item) => {
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onTabChange(item.id)}
            className={`
              pb-4 text-sm font-medium transition-all duration-300 relative flex items-center gap-1.5
              ${isActive 
                ? 'text-white' 
                : 'text-zinc-500 hover:text-zinc-300'
              }
            `}
          >
            <span className="tracking-wide">{item.label}</span>
            {item.id === 'notifications' && unreadCount > 0 && (
              <span className="bg-red-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded-none leading-none shadow-[0_0_10px_rgba(239,68,68,0.4)]">
                {unreadCount}
              </span>
            )}
            
            {isActive && (
              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-white shadow-[0_0_10px_rgba(255,255,255,0.3)]" />
            )}
          </button>
        );
      })}
    </div>
  );
};
