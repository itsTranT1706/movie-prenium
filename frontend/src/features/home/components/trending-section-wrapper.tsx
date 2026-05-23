'use client';

import { useState } from 'react';
import TrendingSection from './trending-section';
import { apiClient } from '@/shared/lib/api';
import type { RecentComment } from '@/features/comments/api/comment.service';
import { useQuery } from '@tanstack/react-query';

/**
 * Trending Section Wrapper with Real Data
 * Displays trending movies, favorites, hot genres, and recent comments
 */
export default function TrendingSectionWrapper() {
    // Check if we are on desktop
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;

    // Fetch recent comments
    const { data: recentComments = [], isLoading: loadingComments } = useQuery({
        queryKey: ['comments', 'recent'],
        queryFn: async () => {
            const commentsResponse = await apiClient.get<RecentComment[]>('/comments/recent?limit=10');
            const comments = commentsResponse.data || [];
            return comments.map((comment: RecentComment) => ({
                id: comment.id,
                username: comment.user?.name || 'Anonymous',
                avatar: comment.user?.avatar || `https://i.pravatar.cc/150?u=${comment.userId}`,
                content: comment.content,
                movieTitle: comment.movie?.title || 'Unknown Movie',
                movieId: comment.movieId,
                movieSlug: comment.movie?.slug,
                movieExternalId: comment.movie?.externalId,
                movieProvider: comment.movie?.provider,
                moviePoster: null,
                isVip: false,
                likeCount: comment.upvotes,
                parent: comment.parent && {
                    user: {
                        name: comment.parent.user.name
                    }
                },
            }));
        },
        enabled: isDesktop,
    });

    // Fetch popular movies (Sôi Nổi Nhất)
    const { data: popularMovies = [], isLoading: loadingPopular } = useQuery({
        queryKey: ['movies', 'popular'],
        queryFn: async () => {
            const popularResponse = await apiClient.getPopularMovies(1);
            const popularResults = popularResponse?.data || popularResponse || [];
            return (Array.isArray(popularResults) ? popularResults : []).slice(0, 5).map((movie: any, index: number) => ({
                id: movie.id,
                externalId: movie.externalId,
                slug: movie.slug,
                provider: movie.provider,
                rank: index + 1,
                title: movie.title,
                posterUrl: movie.posterUrl || 'https://via.placeholder.com/92x138?text=No+Image',
            }));
        },
        enabled: isDesktop,
    });

    // Fetch trending movies (Yêu Thích Nhất)
    const { data: trendingMovies = [], isLoading: loadingTrending } = useQuery({
        queryKey: ['movies', 'trending', 'day'],
        queryFn: async () => {
            const trendingResponse = await apiClient.getTrendingMovies('day');
            const trendingResults = trendingResponse?.data || trendingResponse || [];
            return (Array.isArray(trendingResults) ? trendingResults : []).slice(0, 5).map((movie: any, index: number) => ({
                id: movie.id,
                externalId: movie.externalId,
                slug: movie.slug,
                provider: movie.provider,
                rank: index + 1,
                title: movie.title,
                posterUrl: movie.posterUrl || 'https://via.placeholder.com/92x138?text=No+Image',
            }));
        },
        enabled: isDesktop,
    });

    const loading = isDesktop && (loadingComments || loadingPopular || loadingTrending);

    // Mock hot categories
    const hotCategories = [
        { id: 'hanh-dong', name: 'Hành Động', color: 'bg-red-600' },
        { id: 'tinh-cam', name: 'Tình Cảm', color: 'bg-pink-600' },
        { id: 'hai-huoc', name: 'Hài Hước', color: 'bg-yellow-600' },
        { id: 'kinh-di', name: 'Kinh Dị', color: 'bg-gray-800' },
        { id: 'vien-tuong', name: 'Viễn Tưởng', color: 'bg-blue-600' },
        { id: 'khoa-hoc', name: 'Khoa học', color: 'bg-green-600' },
        { id: 'vo-thuat', name: 'Võ thuật', color: 'bg-purple-600' },

    ];

    return (
        <TrendingSection
            trendingItems={popularMovies}
            favoriteItems={trendingMovies}
            hotCategories={hotCategories}
            recentComments={recentComments}
            loading={loading}
        />
    );
}
