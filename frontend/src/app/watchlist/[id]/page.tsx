'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { apiClient } from '@/shared/lib/api/client';
import { Loader2, AlertTriangle } from 'lucide-react';
import { NavigationLink } from '@/shared/components/ui';

export default function PublicWatchlistPage() {
    const params = useParams();
    const router = useRouter();
    const id = params.id as string;

    const [activeColIndex, setActiveColIndex] = useState(0);

    // Ref for horizontal scrolling
    const rowRef = useRef<HTMLDivElement>(null);

    // Fetch user's public watchlist
    const { data: detailData, isLoading, error } = useQuery({
        queryKey: ['public-watchlist', id],
        queryFn: () => apiClient.getPublicWatchlist(id, 1, 30), // Fetch up to 30 items
        retry: false,
    });

    const success = detailData?.success;
    const watchlist = detailData?.data?.watchlist;
    const movies = detailData?.data?.movies || [];

    // Keyboard navigation
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (movies.length === 0) return;

            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setActiveColIndex(prev => Math.max(0, prev - 1));
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                setActiveColIndex(prev => Math.min(movies.length - 1, prev));
            } else if (e.key === 'Enter') {
                e.preventDefault();
                const activeMovie = movies[activeColIndex]?.movie;
                if (activeMovie) {
                    const slug = activeMovie.slug || activeMovie.id;
                    router.push(`/movies/${slug}`);
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [activeColIndex, movies, router]);

    // Scroll active item into view
    useEffect(() => {
        if (rowRef.current) {
            const activeCard = rowRef.current.children[activeColIndex] as HTMLElement;
            if (activeCard) {
                activeCard.scrollIntoView({
                    behavior: 'smooth',
                    block: 'nearest',
                    inline: 'center',
                });
            }
        }
    }, [activeColIndex]);

    const getMoviePoster = (movie: any) => {
        if (!movie?.posterUrl) return 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?auto=format&fit=crop&w=342&q=80';
        return movie.posterUrl.startsWith('/')
            ? `https://image.tmdb.org/t/p/w342${movie.posterUrl}`
            : movie.posterUrl;
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-[#080808] flex flex-col items-center justify-center text-zinc-400">
                <Loader2 className="w-10 h-10 animate-spin text-white mb-3" />
                <span className="text-sm font-medium">Đang tải danh sách phim...</span>
            </div>
        );
    }

    if (!success || error || !watchlist) {
        return (
            <div className="min-h-screen bg-[#080808] flex items-center justify-center px-4">
                <div className="max-w-md w-full bg-[#121212] border border-white/5 p-8 rounded-2xl text-center space-y-4 shadow-2xl">
                    <div className="inline-flex p-3 rounded-full bg-white/10 text-white">
                        <AlertTriangle className="w-8 h-8" />
                    </div>
                    <h2 className="text-xl font-bold text-white">Không tìm thấy danh sách</h2>
                    <p className="text-sm text-zinc-400">
                        Danh sách này không tồn tại, đã bị xóa hoặc đang ở chế độ riêng tư.
                    </p>
                    <NavigationLink
                        href="/"
                        className="inline-flex items-center justify-center bg-white text-black font-bold text-sm px-6 py-2.5 rounded-lg hover:bg-gray-200 transition-colors w-full"
                    >
                        Trở về Trang chủ
                    </NavigationLink>
                </div>
            </div>
        );
    }

    return (
        <main className="min-h-screen bg-[#050505] text-white flex flex-col overflow-x-hidden select-none font-sans relative pt-32 pb-16 px-6 md:px-16">
            {/* Background Radial Vignette overlay */}
            <div className="absolute inset-0 bg-radial-gradient pointer-events-none z-0 opacity-40"></div>

            {/* Watchlist Name Centered (Pushed down to fit below the global header) */}
            <div className="relative z-10 w-full text-center mb-10 mt-6">
                <h1 className="text-2xl md:text-4xl font-light tracking-wide text-zinc-100 uppercase select-none">
                    {watchlist.name}
                </h1>
            </div>

            {/* Main content viewport */}
            <div className="relative z-10 flex-1 flex flex-col justify-center">
                {/* ROW: Suggestions For You (From watchlist) */}
                <section className="space-y-4">
                    <h2 className="text-lg md:text-xl font-semibold text-zinc-400 pl-2">
                        Suggestions For You
                    </h2>
                    
                    {movies.length === 0 ? (
                        <div className="text-zinc-500 py-10 pl-4 text-sm italic">
                            Danh sách trống. Thêm phim vào để hiển thị.
                        </div>
                    ) : (
                        <div 
                            ref={rowRef}
                            className="flex items-center gap-5 overflow-x-auto py-6 px-2 scrollbar-none snap-x snap-mandatory scroll-smooth"
                        >
                            {movies.map((item: any, idx: number) => {
                                const movie = item.movie;
                                if (!movie) return null;
                                const isFocused = activeColIndex === idx;
                                const slug = movie.slug || movie.id;

                                return (
                                    <div
                                        key={item.id}
                                        onMouseEnter={() => {
                                            setActiveColIndex(idx);
                                        }}
                                        onClick={() => {
                                            router.push(`/movies/${slug}`);
                                        }}
                                        className="flex-shrink-0 w-[140px] md:w-[180px] snap-center cursor-pointer transition-all duration-300 relative group"
                                    >
                                        <div
                                            className={`aspect-[2/3] w-full bg-[#121212] rounded-md overflow-hidden transition-all duration-300 ${
                                                isFocused 
                                                    ? 'scale-105 ring-4 ring-white shadow-[0_0_20px_rgba(255,255,255,0.7)] z-20' 
                                                    : 'opacity-60 scale-95 hover:opacity-100 hover:scale-[0.98]'
                                            }`}
                                        >
                                            <img
                                                src={getMoviePoster(movie)}
                                                alt={movie.title}
                                                className="w-full h-full object-cover select-none pointer-events-none"
                                            />
                                        </div>
                                        
                                        {/* Under-card title display when focused */}
                                        <div
                                            className={`mt-3 text-left transition-all duration-200 ${
                                                isFocused ? 'opacity-100' : 'opacity-0 h-0 overflow-hidden'
                                            }`}
                                        >
                                            <p className="text-xs md:text-sm font-semibold text-white truncate max-w-full">
                                                {movie.title}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>

            {/* Custom scrollbar hides style */}
            <style jsx global>{`
                .scrollbar-none::-webkit-scrollbar {
                    display: none;
                }
                .scrollbar-none {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>
        </main>
    );
}
