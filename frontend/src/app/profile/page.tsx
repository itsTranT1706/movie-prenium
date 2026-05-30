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
  WatchlistSection,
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
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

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
  const queryClient = useQueryClient();

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['favorites', 'continue-watching', 'history', 'settings', 'watchlists'].includes(tabParam)) {
      setActiveTab(tabParam as ProfileTab);
    }
  }, [searchParams]);

  // Favorites Query
  const { data: favoriteMovies = [], isLoading: loadingFavorites } = useQuery({
    queryKey: ['favorites'],
    queryFn: async () => {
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
      return movies;
    },
    enabled: isAuthenticated,
  });

  // Continue Watching Query
  const { data: continueWatchingItems = [], isLoading: loadingContinueWatching } = useQuery({
    queryKey: ['continue-watching'],
    queryFn: async () => {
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
      return items;
    },
    enabled: isAuthenticated,
  });

  // Watch History Query
  const { data: watchHistoryItems = [], isLoading: loadingHistory } = useQuery({
    queryKey: ['watch-history', 50, 0],
    queryFn: async () => {
      const data = await apiClient.getWatchHistory(50, 0);

      const items: HistoryItem[] = data.map((item: any) => ({
        movie: item.movie,
        watchedAt: new Date(item.lastWatchedAt),
        completed: item.completed,
      }));
      return items;
    },
    enabled: isAuthenticated,
  });

  const viewingStats: ViewingStats = {
    moviesWatched: watchHistoryItems.length,
    totalHours: 0,
    favoriteGenres: [],
  };

  const recentMovies: Movie[] = watchHistoryItems.slice(0, 4).map(item => item.movie).filter(Boolean);

  // Mutations
  const removeContinueWatchingMutation = useMutation({
    mutationFn: (movieId: string) => apiClient.removeWatchHistory(movieId),
    onSuccess: () => {
      toast.success('Đã xóa khỏi danh sách xem tiếp');
      queryClient.invalidateQueries({ queryKey: ['continue-watching'] });
      queryClient.invalidateQueries({ queryKey: ['watch-history'] });
    },
    onError: (error) => {
      console.error('Failed to remove from continue watching:', error);
      toast.error('Không thể xóa khỏi danh sách xem tiếp');
    }
  });

  const handleRemoveContinueWatching = async (movieId: string) => {
    removeContinueWatchingMutation.mutate(movieId);
  };

  const removeFavoriteMutation = useMutation({
    mutationFn: (movieId: string) => apiClient.removeFavorite(movieId),
    onSuccess: () => {
      toast.success('Đã xóa khỏi danh sách yêu thích');
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
    },
    onError: (error: any) => {
      console.error('Remove favorite error:', error);
      toast.error(error?.message || 'Không thể xóa khỏi danh sách yêu thích');
    }
  });

  const handleRemoveFavorite = async (movieId: string) => {
    removeFavoriteMutation.mutate(movieId);
  };

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileUpdate) => {
      if (!user?.id) {
        throw new Error('Không tìm thấy thông tin người dùng');
      }
      const updateData = {
        name: data.name,
        avatar: data.avatar,
        bio: data.bio,
        gender: data.gender,
      };
      return apiClient.updateProfile(user.id, updateData);
    },
    onSuccess: async () => {
      toast.success('Cập nhật thông tin thành công');
      await refreshUser();
    },
    onError: (error: any) => {
      toast.error('Không thể cập nhật thông tin');
      console.error('Update profile error:', error);
    }
  });

  const handleUpdateProfile = async (data: ProfileUpdate) => {
    await updateProfileMutation.mutateAsync(data);
  };

  const changePasswordMutation = useMutation({
    mutationFn: async (data: PasswordChange) => {
      if (!user?.id) {
        throw new Error('Không tìm thấy thông tin người dùng');
      }
      return apiClient.changePassword(user.id, {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
    },
    onSuccess: () => {
      toast.success('Đổi mật khẩu thành công');
    },
    onError: (error: any) => {
      toast.error('Không thể đổi mật khẩu. Vui lòng kiểm tra mật khẩu hiện tại');
      console.error('Change password error:', error);
      throw error;
    }
  });

  const handleChangePassword = async (data: PasswordChange) => {
    await changePasswordMutation.mutateAsync(data);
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

          {activeTab === 'watchlists' && (
            <WatchlistSection />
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
