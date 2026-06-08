import { toast } from 'sonner';
import { useAuth, useRequireAuth } from '@/features/auth';
import { apiClient } from '@/shared/lib/api';
import { Movie } from '@/types';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface UseFavoriteOptions {
    movieData?: Partial<Movie>;
}

export function useFavorite(movieId: string | undefined, options?: UseFavoriteOptions) {
    const { isAuthenticated } = useAuth();
    const requireAuth = useRequireAuth();
    const queryClient = useQueryClient();

    // Query to fetch all favorites
    const { data: favorites = [] } = useQuery<any[]>({
        queryKey: ['favorites', 'list'],
        queryFn: async () => {
            const response = await apiClient.getFavorites();
            const data = (response as any)?.data || response;
            return Array.isArray(data) ? data : [];
        },
        enabled: isAuthenticated,
        staleTime: 10 * 1000, // Cache for 10 seconds to prevent redundant fetches
    });

    // Derive favorite status and notification preferences from query data
    const favRecord = favorites.find((fav: any) =>
        movieId && (
            fav.movieId === movieId ||
            fav.movie?.id === movieId ||
            fav.movie?.externalId === movieId ||
            fav.movie?.slug === movieId
        )
    );

    const isFavorite = !!favRecord;
    const notifyOnNewEpisode = favRecord?.notifyOnNewEpisode ?? false;
    const notifyWhenAvailable = favRecord?.notifyWhenAvailable ?? false;
    const availabilityStatus = favRecord?.availabilityStatus ?? 'PENDING';

    // Mutation to add/remove favorite
    const favoriteMutation = useMutation({
        mutationFn: async () => {
            if (!movieId) return;
            if (isFavorite) {
                await apiClient.removeFavorite(movieId);
                return { action: 'removed' };
            } else {
                const movieData = options?.movieData || { provider: 'tmdb' };
                await apiClient.addFavorite(movieId, movieData);
                return { action: 'added' };
            }
        },
        onSuccess: (data) => {
            if (data?.action === 'removed') {
                toast.success('Đã xóa khỏi danh sách yêu thích');
            } else if (data?.action === 'added') {
                toast.success('Đã thêm vào danh sách yêu thích');
            }
            queryClient.invalidateQueries({ queryKey: ['favorites'] });
        },
        onError: (error: any) => {
            console.error('Toggle favorite error:', error);
            const errorMessage = error?.message || '';
            if (errorMessage.includes('already in favorites') || errorMessage.includes('Movie already in favorites')) {
                toast.info('Phim đã có trong danh sách yêu thích');
                queryClient.invalidateQueries({ queryKey: ['favorites'] });
            } else if (errorMessage.includes('not in favorites') || errorMessage.includes('Movie not in favorites')) {
                toast.info('Phim không có trong danh sách yêu thích');
                queryClient.invalidateQueries({ queryKey: ['favorites'] });
            } else {
                toast.error('Có lỗi xảy ra, vui lòng thử lại');
            }
        }
    });

    // Mutation to toggle notification
    const notificationMutation = useMutation({
        mutationFn: async () => {
            if (!movieId) return;
            const res = await apiClient.toggleEpisodeNotification(movieId, options?.movieData);
            return (res as any)?.notifyOnNewEpisode ?? false;
        },
        onSuccess: (isNotifyOn) => {
            if (isNotifyOn) {
                toast.success('🔔 Đã bật chuông nhận thông báo tập mới!');
            } else {
                toast.success('🔕 Đã tắt nhận thông báo tập mới.');
            }
            queryClient.invalidateQueries({ queryKey: ['favorites'] });
        },
        onError: (error) => {
            console.error('Toggle notification error:', error);
            toast.error('Không thể cập nhật trạng thái thông báo, vui lòng thử lại');
        }
    });

    // Mutation to toggle availability notification
    const availabilityNotificationMutation = useMutation({
        mutationFn: async () => {
            if (!movieId) return;
            const res = await apiClient.toggleAvailabilityNotification(movieId, options?.movieData);
            return (res as any)?.notifyWhenAvailable ?? false;
        },
        onSuccess: (isNotifyOn) => {
            if (isNotifyOn) {
                toast.success('🔔 Đã bật nhận thông báo khi phim ra mắt!');
            } else {
                toast.success('🔕 Đã tắt nhận thông báo khi phim ra mắt.');
            }
            queryClient.invalidateQueries({ queryKey: ['favorites'] });
        },
        onError: (error) => {
            console.error('Toggle availability notification error:', error);
            toast.error('Không thể cập nhật trạng thái thông báo, vui lòng thử lại');
        }
    });

    const toggleFavorite = () => {
        requireAuth(() => {
            favoriteMutation.mutate();
        }, 'Vui lòng đăng nhập để lưu phim vào danh sách');
    };

    const toggleNotification = () => {
        requireAuth(() => {
            notificationMutation.mutate();
        }, 'Vui lòng đăng nhập để bật thông báo');
    };

    const toggleAvailabilityNotification = () => {
        requireAuth(() => {
            availabilityNotificationMutation.mutate();
        }, 'Vui lòng đăng nhập để bật thông báo');
    };

    const setIsFavorite = (val: boolean) => {
        // Optimistically update favorites cache query if manual override is called
        queryClient.setQueryData(['favorites', 'list'], (prev: any[] | undefined) => {
            if (!prev) return [];
            if (val) {
                if (prev.some(f => f.movieId === movieId)) return prev;
                return [...prev, { movieId, movie: { id: movieId } }];
            } else {
                return prev.filter(f => f.movieId !== movieId);
            }
        });
    };

    return {
        isFavorite,
        notifyOnNewEpisode,
        notifyWhenAvailable,
        availabilityStatus,
        isLoadingFavorite: favoriteMutation.isPending,
        isLoadingNotify: notificationMutation.isPending || availabilityNotificationMutation.isPending,
        toggleFavorite,
        toggleNotification,
        toggleAvailabilityNotification,
        setIsFavorite
    };
}
