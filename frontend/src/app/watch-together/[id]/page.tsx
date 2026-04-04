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

export const dynamic = 'force-dynamic';

interface PageProps {
    params: Promise<{ id: string }>;
}

export default function WatchTogetherPage({ params }: PageProps) {
    const { id } = use(params);
    const [room, setRoom] = React.useState<any>(null);
    const [movie, setMovie] = React.useState<any>(null);
    const [loading, setLoading] = React.useState(true);
    const { hideLoading } = useLoading();

    React.useEffect(() => {
        async function fetchData() {
            try {
                // Determine if it's a 6-digit public code or a UUID
                const isCode = id.length === 6;
                const endpoint = isCode ? `/watch-together/rooms/code/${id}` : `/watch-together/rooms/${id}`;
                
                // Use apiClient for standardized room fetching
                const roomResponse = await apiClient.get<any>(endpoint);
                console.log(`[Page] Room data (by ${isCode ? 'code' : 'id'}):`, roomResponse);
                
                if (roomResponse.success && roomResponse.data) {
                    const roomData = roomResponse.data;
                    setRoom(roomData);

                    // Fetch full movie details by movieId (TMDB ID or UUID)
                    if (roomData.movieId) {
                        console.log('[Page] Fetching movie details:', roomData.movieId);
                        try {
                            const movieResponse = await apiClient.get<any>(`/movies/${roomData.movieId}`);
                            console.log('[Page] Movie response:', movieResponse);
                            
                            if (movieResponse.success && movieResponse.data) {
                                setMovie(movieResponse.data);
                            }
                        } catch (err) {
                            console.error('[Page] Failed to fetch movie:', err);
                        }
                    }
                }
            } catch (e) {
                console.error('Error fetching watch party data:', e);
            } finally {
                setLoading(false);
                hideLoading();
            }
        }
        fetchData();
    }, [id]);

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
