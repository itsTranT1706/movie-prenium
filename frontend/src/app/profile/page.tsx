'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { useAuth, ProtectedRoute } from '@/features/auth';
import { motion } from 'framer-motion';
import Image from 'next/image';
import {
  ProfileHeroSection,
  ProfileLayout,
  ProfileSidebar,
  ProfileTabs,
  ContinueWatchingSection,
  FavoritesSection,
  WatchHistorySection,
  AccountSettingsSection,
  type ProfileTab,
  type ViewingStats,
  type WatchingItem,
  type HistoryItem,
  type ProfileUpdate,
  type PasswordChange,
} from '@/features/profile';
import { Movie } from '@/types';
import { apiClient } from '@/shared/lib/api/client';

/**
 * Profile Page - Netflix-style Profile with Full API Integration
 */

// Helper to format server name for display
const formatServerName = (name?: string): string | undefined => {
  if (!name) return undefined;
  const lowerName = name.toLowerCase();

  if (lowerName.includes('vietsub') || lowerName.includes('viet sub')) return 'Vietsub';
  if (lowerName.includes('thuyết minh') || lowerName.includes('thuyet minh')) return 'Thuyết minh';
  if (lowerName.includes('lồng tiếng') || lowerName.includes('long tieng')) return 'Lồng tiếng';
  if (lowerName.includes('engsub') || lowerName.includes('eng sub')) return 'Engsub';
  if (lowerName.includes('raw')) return 'Raw';

  const parenMatch = name.match(/\(([^)]+)\)/);
  if (parenMatch) return parenMatch[1];

  return name;
};

export default function ProfilePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isLoading, logout, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState<ProfileTab>('favorites');
  const [favoriteMovies, setFavoriteMovies] = useState<Movie[]>([]);
  const [continueWatchingItems, setContinueWatchingItems] = useState<WatchingItem[]>([]);
  const [watchHistoryItems, setWatchHistoryItems] = useState<HistoryItem[]>([]);
  const [loadingFavorites, setLoadingFavorites] = useState(false);
  const [loadingContinueWatching, setLoadingContinueWatching] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['favorites', 'continue-watching', 'history', 'settings'].includes(tabParam)) {
      setActiveTab(tabParam as ProfileTab);
    }
  }, [searchParams]);

  useEffect(() => {
    const loadFavorites = async () => {
      if (isAuthenticated && activeTab === 'favorites') {
        try {
          setLoadingFavorites(true);
          const response = await apiClient.getFavorites();

          let favoriteData: any[] = [];
          if (response && typeof response === 'object') {
            if ('success' in response && 'data' in response && Array.isArray(response.data)) {
              favoriteData = response.data;
            } else if (Array.isArray(response)) {
              favoriteData = response;
            }
          }

          const movies: Movie[] = favoriteData
            .filter((fav: any) => !!fav.movie)
            .map((fav: any) => ({
              id: fav.movie.id,
              externalId: fav.movie.externalId,
              title: fav.movie.title,
              originalTitle: fav.movie.originalTitle,
              mediaType: fav.movie.mediaType || 'movie',
              description: fav.movie.description,
              posterUrl: fav.movie.posterUrl,
              backdropUrl: fav.movie.backdropUrl,
              trailerUrl: fav.movie.trailerUrl,
              releaseDate: fav.movie.releaseDate,
              duration: fav.movie.duration,
              rating: fav.movie.rating,
              genres: fav.movie.genres || [],
            }));

          setFavoriteMovies(movies);
        } catch (error) {
          console.error('❌ Failed to load favorites:', error);
          toast.error('Không thể tải danh sách yêu thích');
          setFavoriteMovies([]);
        } finally {
          setLoadingFavorites(false);
        }
      }
    };

    loadFavorites();
  }, [activeTab, isAuthenticated]);

  useEffect(() => {
    const loadContinueWatching = async () => {
      if (isAuthenticated && activeTab === 'continue-watching') {
        try {
          setLoadingContinueWatching(true);
          const data = await apiClient.getContinueWatching(20);

          const items: WatchingItem[] = data.map((item: any) => ({
            movie: item.movie,
            progress: 0,
            lastWatchedAt: new Date(item.lastWatchedAt),
            currentEpisode: item.episodeNumber ? `Tập ${item.episodeNumber}` : undefined,
            serverName: item.serverName,
            serverId: item.serverName,
            serverDisplayName: item.serverDisplayName || formatServerName(item.serverName),
            remainingTime: undefined,
          }));

          setContinueWatchingItems(items);
        } catch (error) {
          console.error('Failed to load continue watching:', error);
          toast.error('Không thể tải danh sách xem tiếp');
          setContinueWatchingItems([]);
        } finally {
          setLoadingContinueWatching(false);
        }
      }
    };

    loadContinueWatching();
  }, [activeTab, isAuthenticated]);

  useEffect(() => {
    const loadHistory = async () => {
      if (isAuthenticated && activeTab === 'history') {
        try {
          setLoadingHistory(true);
          const data = await apiClient.getWatchHistory(50, 0);

          const items: HistoryItem[] = data.map((item: any) => ({
            movie: item.movie,
            watchedAt: new Date(item.lastWatchedAt),
            completed: item.completed,
          }));

          setWatchHistoryItems(items);
        } catch (error) {
          console.error('Failed to load watch history:', error);
          toast.error('Không thể tải lịch sử xem');
          setWatchHistoryItems([]);
        } finally {
          setLoadingHistory(false);
        }
      }
    };

    loadHistory();
  }, [activeTab, isAuthenticated]);

  const viewingStats: ViewingStats = {
    moviesWatched: watchHistoryItems.length,
    totalHours: 0,
    favoriteGenres: [],
  };

  const recentMovies: Movie[] = watchHistoryItems.slice(0, 4).map(item => item.movie).filter(Boolean);

  const handleRemoveContinueWatching = async (movieId: string) => {
    try {
      await apiClient.removeWatchHistory(movieId);
      toast.success('Đã xóa khỏi danh sách xem tiếp');
      setContinueWatchingItems(prev => prev.filter(i => i.movie.id !== movieId));
    } catch (error) {
      console.error('Failed to remove from continue watching:', error);
      toast.error('Không thể xóa khỏi danh sách xem tiếp');
    }
  };

  const handleRemoveFavorite = async (movieId: string) => {
    try {
      await apiClient.removeFavorite(movieId);
      toast.success('Đã xóa khỏi danh sách yêu thích');
      setFavoriteMovies(prev => prev.filter(m => m.id !== movieId));
    } catch (error: any) {
      console.error('Remove favorite error:', error);
      toast.error(error?.message || 'Không thể xóa khỏi danh sách yêu thích');
    }
  };

  const handleUpdateProfile = async (data: ProfileUpdate) => {
    try {
      if (!user?.id) {
        toast.error('Không tìm thấy thông tin người dùng');
        return;
      }
      const updateData = {
        name: data.name,
        avatar: data.avatar,
        bio: data.bio,
        gender: data.gender,
      };
      await apiClient.updateProfile(user.id, updateData);
      toast.success('Cập nhật thông tin thành công');
      await refreshUser();
    } catch (error) {
      toast.error('Không thể cập nhật thông tin');
      console.error('Update profile error:', error);
      throw error;
    }
  };

  const handleChangePassword = async (data: PasswordChange) => {
    try {
      if (!user?.id) {
        toast.error('Không tìm thấy thông tin người dùng');
        return;
      }
      await apiClient.changePassword(user.id, {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      toast.success('Đổi mật khẩu thành công');
    } catch (error) {
      toast.error('Không thể đổi mật khẩu. Vui lòng kiểm tra mật khẩu hiện tại');
      console.error('Change password error:', error);
      throw error;
    }
  };

  const handleLogout = () => {
    logout();
    toast.info('Bạn đã đăng xuất');
    router.push('/');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] pt-20 flex flex-col items-center justify-center">
        <div className="relative flex items-center justify-center">
          <div className="animate-pulse">
            <div className="w-16 h-16 border-4 border-[#e50914] border-t-transparent rounded-full animate-spin" />
          </div>
        </div>
        <p className="text-gray-400 mt-4">Đang tải...</p>
        
        <div className="fixed bottom-0 right-0 w-full pointer-events-none flex justify-center">
          <img
            src="https://gist.githubusercontent.com/brudnak/aba00c9a1c92d226f68e8ad8ba1e0a40/raw/nyan-cat.gif"
            alt="Loading..."
            className="h-24 w-auto object-contain mb-2 mr-4"
          />
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  const sidebar = (
    <ProfileSidebar
      user={user}
      onLogout={handleLogout}
    />
  );

  const tabs = (
    <ProfileTabs
      activeTab={activeTab}
      onTabChange={setActiveTab}
    />
  );

  return (
    <ProtectedRoute redirectTo="/login">
      <ProfileLayout
        user={user}
        sidebar={sidebar}
        tabs={tabs}
      >
        <div className="space-y-10">
          {activeTab === 'continue-watching' && (
            <ContinueWatchingSection
              items={continueWatchingItems}
              onRemove={handleRemoveContinueWatching}
              onPlay={() => { }}
              isLoading={loadingContinueWatching}
            />
          )}

          {activeTab === 'favorites' && (
            <FavoritesSection
              movies={favoriteMovies}
              onRemove={handleRemoveFavorite}
              isLoading={loadingFavorites}
            />
          )}

          {activeTab === 'history' && (
            <WatchHistorySection
              items={watchHistoryItems}
              isLoading={loadingHistory}
            />
          )}

          {activeTab === 'settings' && (
            <AccountSettingsSection
              user={user}
              onUpdateProfile={handleUpdateProfile}
              onChangePassword={handleChangePassword}
            />
          )}
        </div>
      </ProfileLayout>
    </ProtectedRoute>
  );
}
