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
                const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
                const baseUrl = apiUrl.includes('/api/v1') ? apiUrl : `${apiUrl}/api/v1`;

                const roomData = await fetch(`${baseUrl}/watch-together/rooms/${id}`).then(r => r.json());
                console.log('[Page] Room data:', roomData);
                setRoom(roomData);

                // Always fetch full movie details separately (sources are not in room response)
                if (roomData && roomData.movieId) {
                    console.log('[Page] Fetching movie details:', roomData.movieId);
                    try {
                        const movieResponse = await fetch(`${baseUrl}/movies/${roomData.movieId}`).then(r => r.json());
                        console.log('[Page] Movie response:', movieResponse);
                        // API returns { success, data: { ...movie, sources } } — unwrap .data
                        const movieData = movieResponse?.data || movieResponse;
                        setMovie(movieData);
                    } catch (err) {
                        console.error('[Page] Failed to fetch movie:', err);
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
        <WatchTogetherProvider>
            <WatchTogetherClient roomId={id} initialRoom={room} movie={movie} />
        </WatchTogetherProvider>
    );
}
