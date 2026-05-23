'use client';

import React, { use } from 'react';
import { WatchTogetherProvider } from '@/features/watch-together/context/watch-together-context';
import { useLoading } from '@/shared/contexts';
import { WatchPartyControls } from '@/features/watch-together/components/watch-party-controls';
import { VideoGrid } from '@/features/watch-together/components/video-grid';
import { WatchPageClient } from '@/features/watch'; // Assuming we reuse this or creating a new client?
import { notFound } from 'next/navigation';
// import { SyncVideoPlayer } from ... if we had one.

// For now, we reuse WatchPageClient but we might need to wrap or modify it to accept sync controls.
// Or we create a dedicated WatchTogetherClient.
// Given time constraints, let's create a dedicated simplified client for now.
import { WatchTogetherClient } from './client';
import { apiClient } from '@/shared/lib/api/client';
import { ProtectedRoute } from '@/features/auth';
import { useQuery } from '@tanstack/react-query';

export const dynamic = 'force-dynamic';

interface PageProps {
    params: Promise<{ id: string }>;
}

export default function WatchTogetherPage({ params }: PageProps) {
    const { id } = use(params);
    const isCode = id.length === 6;
    const roomEndpoint = isCode ? `/watch-together/rooms/code/${id}` : `/watch-together/rooms/${id}`;
    const { hideLoading } = useLoading();

    // Query for room data
    const { data: roomResponse, isLoading: isRoomLoading } = useQuery({
        queryKey: ['watch-together', 'room', id],
        queryFn: () => apiClient.get<any>(roomEndpoint),
    });

    const room = roomResponse?.success ? roomResponse.data : null;
    const movieId = room?.movieId;

    // Query for movie details (dependent on room query)
    const { data: movieResponse, isLoading: isMovieLoading } = useQuery({
        queryKey: ['movie', movieId],
        queryFn: () => apiClient.get<any>(`/movies/${movieId}`),
        enabled: !!movieId,
    });

    const movie = movieResponse?.success ? movieResponse.data : null;
    const loading = isRoomLoading || (!!movieId && isMovieLoading);

    React.useEffect(() => {
        if (!loading) {
            hideLoading();
        }
    }, [loading, hideLoading]);

    if (loading) {
        return null; // Global overlay is already showing
    }

    if (!room) {
        return notFound();
    }

    return (
        <ProtectedRoute>
            <WatchTogetherProvider>
                <WatchTogetherClient roomId={room.id} publicCode={room.publicCode} initialRoom={room} movie={movie} />
            </WatchTogetherProvider>
        </ProtectedRoute>
    );
}
