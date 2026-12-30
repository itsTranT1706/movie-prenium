import { serverApi } from '@/shared/lib/api/server';
import TheaterMoviesSection from './theater-movies-section';
import Top10MoviesSection from './top10-movies-section';
import UpcomingMoviesSection from './upcoming-movies-section';
import AnimeShowcaseSection from './anime-showcase-section';
import WideCuratedSection from './wide-curated-section';
import Top10LeaderboardSection from './top10-leaderboard-section';
import { CountryMoviesWrapper } from './country-movies-wrapper';
import MovieRow from '@/shared/components/ui/movie-row';
import { Suspense } from 'react';
import { LazySection } from '@/shared/components/ui';
import { Top10MoviesSkeleton, WideCuratedSkeleton } from './skeletons';
import AiRecommendationSection from './ai-recommendation-section';
import { ageLabel } from '@/shared/lib/film-info';

/**
 * Individual Curated Section (Server Component)
 */
async function CuratedSection({ list }: { list: any }) {
    try {
        // For COUNTRY_ROW, we don't need to fetch movies from the curated list
        // as it fetches its own data from the API
        if (list.layoutType === 'COUNTRY_ROW') {
            return <CountryMoviesWrapper />;
        }

        // Fetch only 10 movies (5 for BACKDROP_ROW / Theater) for the homepage optimization
        const limit = list.layoutType === 'BACKDROP_ROW' ? 5 : 10;
        const { movies: moviesData, total } = await serverApi.getCuratedMovies(list.key, true, limit);
        
        if (!moviesData || moviesData.length === 0) return null;
 
        // Map to expected UI format
        const mappedMovies = moviesData.map((movie: any, index: number) => ({
            id: movie.id,
            externalId: movie.externalId,
            slug: movie.slug,
            provider: movie.provider,
            title: movie.title,
            subtitle: movie.originalTitle,
            backdropUrl: movie.backdropUrl || movie.posterUrl || '',
            posterUrl: movie.posterUrl || movie.backdropUrl || '',
            logoUrl: movie.logoUrl,
            trailerUrl: movie.trailerUrl || '',
            rating: movie.rating || 0,
            year: movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : new Date().getFullYear(),
            description: movie.description || '',
            genres: movie.genres || [],
            ageRating: ageLabel(movie, 'T13'),
            isExclusive: movie.isExclusive,
            info: movie.info,
            duration: movie.duration ? `${Math.floor(movie.duration / 60)}h ${movie.duration % 60}m` : undefined,
            rank: index + 1, // For Top 10
            hasComingSoonBadge: list.layoutType === 'UPCOMING', // For Upcoming
            lang: movie.lang || 'Vietsub',
            episodeCurrent: movie.episodeCurrent,
            quality: movie.quality || 'HD',
            isBilingual: movie.isBilingual,
        }));
 
        // Render based on layout type
        const displayTitle = list.title || `Danh sách ${list.key}`;
        const viewAllHref = total > limit ? `/movies/curated/${list.key}` : undefined;

        switch (list.layoutType) {
            case 'BACKDROP_ROW':
                return (
                    <>
                        <div className="hidden md:block">
                            <TheaterMoviesSection 
                                key={`desktop-${list.id}`} 
                                movies={mappedMovies as any} 
                                title={displayTitle}
                                viewAllHref={viewAllHref}
                            />
                        </div>
                        <div className="md:hidden">
                            <MovieRow 
                                key={`mobile-${list.id}`} 
                                title={displayTitle} 
                                movies={mappedMovies as any} 
                                fluid
                                href={viewAllHref}
                            />
                        </div>
                    </>
                );
            
            case 'TOP_10':
                return (
                    <Top10MoviesSection 
                        key={list.id} 
                        movies={mappedMovies as any} 
                        title={displayTitle}
                        viewAllHref={viewAllHref}
                    />
                );
            
            case 'UPCOMING':
                return (
                    <UpcomingMoviesSection 
                        key={list.id} 
                        movies={mappedMovies as any} 
                        title={displayTitle}
                        viewAllHref={viewAllHref}
                    />
                );
            
            case 'ANIME':
                return (
                    <>
                        <div className="hidden md:block">
                            <AnimeShowcaseSection 
                                key={`desktop-${list.id}`} 
                                movies={mappedMovies as any} 
                            />
                        </div>
                        <div className="md:hidden">
                            <MovieRow 
                                key={`mobile-${list.id}`} 
                                title={displayTitle} 
                                movies={mappedMovies as any} 
                                fluid
                                href={viewAllHref}
                            />
                        </div>
                    </>
                );

            case 'WIDE_CARD':
                return (
                    <>
                        <div className="hidden md:block">
                            <WideCuratedSection 
                                key={`desktop-${list.id}`} 
                                movies={mappedMovies as any} 
                                title={displayTitle}
                                viewAllHref={viewAllHref}
                            />
                        </div>
                        <div className="md:hidden">
                            <MovieRow 
                                key={`mobile-${list.id}`} 
                                title={displayTitle} 
                                movies={mappedMovies as any} 
                                fluid
                                href={viewAllHref}
                            />
                        </div>
                    </>
                );

            case 'POSTER_ROW':
            default:
                return (
                    <MovieRow 
                        key={list.id} 
                        title={displayTitle} 
                        movies={mappedMovies as any} 
                        fluid
                        href={viewAllHref}
                    />
                );
        }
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
        
        console.log(`[Home] Loaded ${lists?.length || 0} curated lists`);
        
        if (!lists || lists.length === 0) {
            // Fallback: If no lists are defined, at least try to show the country row
            return (
                <div className="space-y-12">
                    <Suspense fallback={<div className="h-64 animate-pulse bg-white/5 rounded-3xl" />}>
                        <CountryMoviesWrapper />
                    </Suspense>
                </div>
            );
        }

        // Filter out the internal lists used by COUNTRY_ROW to prevent duplication
        const internalLists = ['KOREA_MOVIES', 'CHINA_MOVIES', 'USUK_MOVIES'];
        const visibleLists = lists.filter(l => !internalLists.includes(l.key));
        
        // Check if we have a COUNTRY_ROW list defined
        const hasCountryRowList = lists.some(l => l.layoutType === 'COUNTRY_ROW');

        return (
            <div className="space-y-12">
                {/* 0. Leaderboard (Day/Week/Month) */}
                <Top10LeaderboardSection />

                {/* AI Recommendations (Client Component, only shows if authenticated & has data) */}
                <AiRecommendationSection />

                {/* 1. Render manual lists from Admin */}
                {visibleLists.map((list) => (
                    <LazySection key={list.id} minHeight="400px" rootMargin="200px">
                        <Suspense fallback={
                            list.layoutType === 'TOP_10'
                                ? <Top10MoviesSkeleton />
                                : list.layoutType === 'WIDE_CARD'
                                    ? <WideCuratedSkeleton />
                                    : <div className="h-64 animate-pulse bg-white/5 rounded-3xl" />
                        }>
                            <CuratedSection list={list} />
                        </Suspense>
                    </LazySection>
                ))}

                {/* 2. If NO country row was rendered via visibleLists, render it as a fallback 
                   to ensure it always appears if data exists */}
                {!hasCountryRowList && (
                    <LazySection minHeight="400px" rootMargin="200px">
                        <Suspense fallback={<div className="h-64 animate-pulse bg-white/5 rounded-3xl" />}>
                            <CountryMoviesWrapper />
                        </Suspense>
                    </LazySection>
                )}
            </div>
        );
    } catch (error) {
        console.error('[Server] Failed to fetch dynamic curated sections:', error);
        return (
            <div className="space-y-12">
                <Suspense fallback={<div className="h-64 animate-pulse bg-white/5 rounded-3xl" />}>
                    <CountryMoviesWrapper />
                </Suspense>
            </div>
        );
    }
}
