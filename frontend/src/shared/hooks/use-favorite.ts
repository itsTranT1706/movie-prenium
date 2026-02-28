import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useAuth, useRequireAuth } from '@/features/auth';
import { apiClient } from '@/shared/lib/api';
import { Movie } from '@/types';

interface UseFavoriteOptions {
    movieData?: Partial<Movie>;
}

export function useFavorite(movieId: string | undefined, options?: UseFavoriteOptions) {
    const { isAuthenticated } = useAuth();
    const requireAuth = useRequireAuth();
    const [isFavorite, setIsFavorite] = useState(false);
    const [isLoadingFavorite, setIsLoadingFavorite] = useState(false);

    // Initial check
    useEffect(() => {
        const checkFavoriteStatus = async () => {
            if (!isAuthenticated || !movieId) return;
            try {
                const response = await apiClient.getFavorites();
                const data = (response as any)?.data || response;
                const favoriteMovies = Array.isArray(data) ? data : [];

                const isFav = favoriteMovies.some((fav: any) =>
                    fav.movieId === movieId ||
                    fav.movie?.id === movieId ||
                    fav.movie?.externalId === movieId
                );
                setIsFavorite(isFav);
            } catch (error) {
                console.error('Failed to check favorite status:', error);
            }
        };

        checkFavoriteStatus();
    }, [isAuthenticated, movieId]);

    const toggleFavorite = async () => {
        requireAuth(async () => {
            if (!movieId || isLoadingFavorite) return;

            try {
                setIsLoadingFavorite(true);

                if (isFavorite) {
                    await apiClient.removeFavorite(movieId);
                    setIsFavorite(false);
                    toast.success('Đã xóa khỏi danh sách yêu thích');
                } else {
                    // Provide fallback data if API needs it for insertion
                    const movieData = options?.movieData || { provider: 'tmdb' };
                    await apiClient.addFavorite(movieId, movieData);
                    setIsFavorite(true);
                    toast.success('Đã thêm vào danh sách yêu thích');
                }
            } catch (error: any) {
                console.error('Toggle favorite error:', error);

                // Rollback logic for optimistic UI or common errors
                const errorMessage = error?.message || '';
                if (errorMessage.includes('already in favorites') || errorMessage.includes('Movie already in favorites')) {
                    setIsFavorite(true);
                    toast.info('Phim đã có trong danh sách yêu thích');
                } else if (errorMessage.includes('not in favorites') || errorMessage.includes('Movie not in favorites')) {
                    setIsFavorite(false);
                    toast.info('Phim không có trong danh sách yêu thích');
                } else {
                    toast.error('Có lỗi xảy ra, vui lòng thử lại');
                }
            } finally {
                setIsLoadingFavorite(false);
            }
        }, 'Vui lòng đăng nhập để lưu phim vào danh sách');
    };

    return {
        isFavorite,
        isLoadingFavorite,
        toggleFavorite,
        setIsFavorite // Allow manual override if needed (e.g., from lists)
    };
}
