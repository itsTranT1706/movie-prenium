'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiClient } from '@/shared/lib/api/client';

function mapMovieData(movie: any, movieId: string) {
    return {
        externalId: movie.externalId || (/^\d+$/.test(String(movie.id)) ? String(movie.id) : undefined),
        title: movie.title || movie.name,
        originalTitle: movie.originalTitle || movie.title || movie.name,
        mediaType: movie.mediaType || 'movie',
        description: movie.description || movie.overview,
        posterUrl: movie.posterUrl || movie.poster_path,
        backdropUrl: movie.backdropUrl || movie.backdrop_path,
        trailerUrl: movie.trailerUrl,
        releaseDate: movie.releaseDate || movie.release_date || movie.first_air_date,
        duration: movie.duration,
        rating: movie.rating || movie.vote_average,
        genres: movie.genres || [],
        provider: movie.provider || 'tmdb',
        slug: movie.slug,
    };
}

export function useWatchlistMutations(movieId: string, movie: any) {
    const queryClient = useQueryClient();

    const createListMutation = useMutation({
        mutationFn: (data: { name: string; isPublic: boolean }) => apiClient.createWatchlist(data),
        onSuccess: (res) => {
            if (res.success) {
                toast.success('Đã tạo danh sách mới.');
                queryClient.invalidateQueries({ queryKey: ['watchlists'] });
            } else {
                toast.error(res.error || 'Lỗi khi tạo danh sách.');
            }
        },
        onError: (err: any) => {
            toast.error(err?.message || 'Lỗi khi tạo danh sách.');
        },
    });

    const toggleMovieMutation = useMutation({
        mutationFn: async ({ watchlistId, isAdded }: { watchlistId: string; isAdded: boolean }) => {
            if (isAdded) {
                return apiClient.removeMovieFromWatchlist(watchlistId, movieId);
            }
            return apiClient.addMovieToWatchlist(watchlistId, movieId, mapMovieData(movie, movieId));
        },
        onMutate: async ({ watchlistId, isAdded }) => {
            await queryClient.cancelQueries({ queryKey: ['watchlists-containing', movieId] });
            await queryClient.cancelQueries({ queryKey: ['watchlists'] });

            const previousContaining = queryClient.getQueryData(['watchlists-containing', movieId]);
            const previousWatchlists = queryClient.getQueryData(['watchlists']);

            queryClient.setQueryData(['watchlists-containing', movieId], (old: any) => {
                const currentIds = old?.data || [];
                const nextIds = isAdded
                    ? currentIds.filter((id: string) => id !== watchlistId)
                    : [...currentIds, watchlistId];
                return { ...old, data: nextIds };
            });

            queryClient.setQueryData(['watchlists'], (old: any) => {
                const currentLists = old?.data?.watchlists || [];
                const nextLists = currentLists.map((list: any) => {
                    if (list.id === watchlistId) {
                        return {
                            ...list,
                            movieCount: Math.max(0, (list.movieCount || 0) + (isAdded ? -1 : 1)),
                        };
                    }
                    return list;
                });
                return { ...old, data: { ...(old?.data || {}), watchlists: nextLists } };
            });

            return { previousContaining, previousWatchlists };
        },
        onError: (err: any, _variables, context: any) => {
            if (context?.previousContaining) {
                queryClient.setQueryData(['watchlists-containing', movieId], context.previousContaining);
            }
            if (context?.previousWatchlists) {
                queryClient.setQueryData(['watchlists'], context.previousWatchlists);
            }
            toast.error(err?.message || 'Lỗi khi cập nhật danh sách.');
        },
        onSuccess: (_res, variables) => {
            toast.success(variables.isAdded ? 'Đã xóa khỏi danh sách.' : 'Đã thêm vào danh sách.');
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['watchlists-containing', movieId] });
            queryClient.invalidateQueries({ queryKey: ['watchlists'] });
        },
    });

    return { createListMutation, toggleMovieMutation };
}