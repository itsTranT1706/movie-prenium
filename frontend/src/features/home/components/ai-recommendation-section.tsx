'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { apiClient } from '@/shared/lib/api/client';
import MovieRow from '@/shared/components/ui/movie-row';
import { Movie } from '@/types';
import { Sparkles } from 'lucide-react';

export default function AiRecommendationSection() {
    const { user, isAuthenticated } = useAuth();
    const [movies, setMovies] = useState<Movie[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;
        const fetchRecommendations = async () => {
            if (!isAuthenticated) {
                setLoading(false);
                return;
            }
            
            try {
                const res = await apiClient.getRecommendations(10);
                if (res.success && res.data && isMounted) {
                    setMovies(res.data);
                }
            } catch (err) {
                console.error('Failed to fetch recommendations:', err);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        fetchRecommendations();
        return () => { isMounted = false; };
    }, [isAuthenticated, user?.id]); // Re-fetch if user changes

    // Don't render anything if loading, not authenticated, or no data (fallback for new users)
    if (loading || !isAuthenticated || movies.length === 0) {
        return null;
    }

    return (
        <div className="relative overflow-hidden group">
            {/* Soft AI background glow effect */}
            <div className="absolute top-0 left-1/4 w-1/2 h-full bg-blue-600/10 blur-[100px] -z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-1000 pointer-events-none" />
            
            <MovieRow 
                title="DÀNH RIÊNG CHO BẠN"
                movies={movies as any} 
                fluid 
            />
        </div>
    );
}
