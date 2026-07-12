'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/shared/lib/api/client';

export function useWatchlistData(movieId: string, isAuthenticated: boolean, enabled: boolean) {
    const { data: watchlistsData, isLoading: isLoadingLists } = useQuery({
        queryKey: ['watchlists'],
        queryFn: () => apiClient.getWatchlists(1, 100),
        enabled: isAuthenticated && enabled,
    });

    const watchlists = watchlistsData?.data?.watchlists || [];

    const { data: containingData, isLoading: isLoadingContaining } = useQuery({
        queryKey: ['watchlists-containing', movieId],
        queryFn: () => apiClient.getWatchlistsContainingMovie(movieId),
        enabled: isAuthenticated && enabled,
    });

    const containingListIds: string[] = containingData?.data || [];

    return { watchlists, isLoadingLists, containingListIds, isLoadingContaining };
}