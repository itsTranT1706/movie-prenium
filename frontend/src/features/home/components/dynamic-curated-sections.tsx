import { serverApi } from '@/shared/lib/api/server';
import TheaterMoviesSection from './theater-movies-section';
import { MovieRow } from '@/features/movies';
import { Suspense } from 'react';

/**
 * Individual Curated Section (Server Component)
 */
async function CuratedSection({ list }: { list: any }) {
    try {
        // Fetch movies for this specific list
        const moviesData = await serverApi.getCuratedMovies(list.key);
        
        if (!moviesData || moviesData.length === 0) return null;

        // Map to expected UI format
        const mappedMovies = moviesData.map((movie: any) => ({
            id: movie.id,
            externalId: movie.externalId,
            slug: movie.slug,
            provider: movie.provider,
            title: movie.title,
            subtitle: movie.originalTitle,
            backdropUrl: movie.backdropUrl || '',
            posterUrl: movie.posterUrl || '',
            logoUrl: movie.logoUrl,
            trailerUrl: movie.trailerUrl || '',
            rating: movie.rating || 0,
            year: movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : new Date().getFullYear(),
            genres: movie.genres || [],
            ageRating: movie.ageRating,
            duration: movie.duration ? `${Math.floor(movie.duration / 60)}h ${movie.duration % 60}m` : undefined,
        }));

        // Render based on layout type
        const displayTitle = list.title || `Danh sách ${list.key}`;

        if (list.layoutType === 'BACKDROP_ROW') {
            return (
                <TheaterMoviesSection 
                    key={list.id} 
                    movies={mappedMovies} 
                    title={displayTitle}
                />
            );
        }

        // Default to POSTER_ROW
        return (
            <MovieRow 
                key={list.id} 
                title={displayTitle} 
                movies={mappedMovies as any} 
                fluid
            />
        );
    } catch (error) {
        console.error(`[Server] Failed to fetch movies for list ${list.key}:`, error);
        return null;
    }
}

/**
 * Dynamic Curated Sections Component
 * Fetches all active curated lists and renders them on the homepage
 */
export default async function DynamicCuratedSections() {
    try {
        // Fetch all active curated lists
        const lists = await serverApi.getCuratedLists();
        
        if (!lists || lists.length === 0) return null;

        return (
            <div className="space-y-12">
                {lists.map((list) => (
                    <Suspense key={list.id} fallback={<div className="h-64 animate-pulse bg-white/5 rounded-3xl" />}>
                        <CuratedSection list={list} />
                    </Suspense>
                ))}
            </div>
        );
    } catch (error) {
        console.error('[Server] Failed to fetch dynamic curated sections:', error);
        return null;
    }
}
