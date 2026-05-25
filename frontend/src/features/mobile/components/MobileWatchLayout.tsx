'use client';

import { useState } from 'react';
import { Heart, Bell, BellRing, Users, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { MobileWatchPlayer } from './MobileWatchPlayer';
import { MobileWatchContent } from './MobileWatchContent';
import { NavigationLink, ExpandableText } from '@/shared/components/ui';
import { useFavorite } from '@/shared/hooks/use-favorite';

interface MobileWatchLayoutProps {
    movie: any;
    seasons: any[];
    currentServerId?: string;
    currentEpisodeId?: string;
    videoUrl: string;
}

export function MobileWatchLayout({
    movie,
    seasons,
    currentServerId,
    currentEpisodeId,
    videoUrl,
}: MobileWatchLayoutProps) {
    // Standard useFavorite hook integration to control Favorites and Notification Bell
    const {
        isFavorite,
        notifyOnNewEpisode,
        isLoadingFavorite,
        isLoadingNotify,
        toggleFavorite,
        toggleNotification
    } = useFavorite(movie?.externalId || movie?.id, {
        movieData: {
            title: movie?.title,
            originalTitle: movie?.originalTitle || movie?.subtitle,
            mediaType: movie?.mediaType,
            description: movie?.description,
            posterUrl: movie?.posterUrl,
            backdropUrl: movie?.backdropUrl,
            releaseDate: movie?.releaseDate || (movie?.year ? `${movie?.year}-01-01` : undefined),
            duration: movie?.duration,
            rating: movie?.rating,
            genres: movie?.genres || [],
        }
    });

    const isTVSeries = movie.mediaType === 'TV' || movie.mediaType === 'tv' || movie.mediaType === 'series' || (seasons && seasons.length > 0);

    return (
        <div className="flex flex-col min-h-screen bg-[#0a0a0a] pb-24">
            {/* Player Section */}
            <MobileWatchPlayer
                videoUrl={videoUrl}
                title={movie.title}
                posterUrl={movie.backdropUrl || movie.posterUrl}
                movieId={getWatchUrlId(movie) || movie.slug || movie.id}
                seasons={seasons}
                currentServerId={currentServerId}
                currentEpisodeId={currentEpisodeId}
            />

            {/* Episode List & Server Selectors at the VERY TOP (Right below player) */}
            <div className="border-b border-white/5 pb-2">
                <MobileWatchContent
                    movie={movie}
                    seasons={seasons}
                    currentSeasonId={currentServerId}
                    currentEpisodeId={currentEpisodeId}
                />
            </div>

            {/* Info Section (Title & Metadata) */}
            <div className="px-4  pb-6">
                <div className="flex justify-start">
                    <img 
                        src="/logo-phephim-remake.png" 
                        alt="PhePhim Logo" 
                        className="h-20 w-auto object-contain -ml-5 filter drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
                    />
                </div>
                <h1 className="text-2xl font-black text-white mb-4 leading-tight -mt-4 relative z-10">{movie.title}</h1>

                {/* Dynamic Mobile Action Buttons Row */}
                <div className="flex items-center gap-5 mb-6 px-1">
                    
                    {/* Favorite (Yêu thích) Heart Button */}
                    <button
                        onClick={toggleFavorite}
                        className="flex flex-col items-center gap-1.5 min-w-[52px] text-zinc-400 hover:text-white transition-all group outline-none"
                        disabled={isLoadingFavorite}
                    >
                        <div className={`
                            w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 group-active:scale-90
                            ${isFavorite 
                                ? 'bg-zinc-950 border border-white text-white shadow-[0_0_10px_rgba(255,255,255,0.15)]' 
                                : 'bg-zinc-950 border border-white/5 text-zinc-400'
                            }
                        `}>
                            {isLoadingFavorite ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current text-white' : ''}`} />
                            )}
                        </div>
                        <span className={`text-[10px] font-black uppercase tracking-wider transition-colors duration-300 ${isFavorite ? 'text-white' : 'text-zinc-500'}`}>
                            Yêu thích
                        </span>
                    </button>

                    {/* Notification Bell (Nhận thông báo tập mới) - Renders for Series */}
                    {isTVSeries && (
                        <button
                            onClick={toggleNotification}
                            className="flex flex-col items-center gap-1.5 min-w-[52px] text-zinc-400 hover:text-white transition-all group outline-none"
                            disabled={isLoadingNotify}
                        >
                            <div className={`
                                w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 group-active:scale-90
                                ${notifyOnNewEpisode 
                                    ? 'bg-zinc-950 border border-white text-white shadow-[0_0_10px_rgba(255,255,255,0.15)]' 
                                    : 'bg-zinc-950 border border-white/5 text-zinc-400'
                                }
                            `}>
                                {isLoadingNotify ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    <Bell className={`w-5 h-5 ${notifyOnNewEpisode ? 'fill-current text-white' : ''}`} />
                                )}
                            </div>
                            <span className={`text-[10px] font-black uppercase tracking-wider transition-colors duration-300 ${notifyOnNewEpisode ? 'text-white' : 'text-zinc-500'}`}>
                                Nhận tin
                            </span>
                        </button>
                    )}

                    {/* Xem chung - Watch Together (Create or join rooms on mobile) */}
                    <NavigationLink
                        href="/watch-together"
                        className="flex flex-col items-center gap-1.5 min-w-[52px] text-zinc-400 hover:text-white transition-all group"
                    >
                        <div className="w-11 h-11 rounded-full bg-zinc-950 border border-white/5 flex items-center justify-center group-active:scale-90 transition-all group-hover:border-white/10">
                            <Users className="w-5 h-5 text-zinc-400 group-hover:text-white transition-colors" />
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500 group-hover:text-zinc-300 transition-colors">
                            Xem chung
                        </span>
                    </NavigationLink>
                </div>

                {/* Metadata Badges Hierarchy */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-400 mb-4 px-1">
                    {movie.rating && (
                        <span className="flex items-center gap-1 text-[#f5c518] font-black">
                            ★ {movie.rating.toFixed(1)} IMDb
                        </span>
                    )}
                    <span>{movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : (movie.year || '2026')}</span>
                    {movie.duration && <span>{movie.duration} phút</span>}
                    <span className="px-1.5 py-0.5 border border-zinc-700 bg-zinc-900/50 rounded text-[9px] text-zinc-300 font-bold tracking-widest uppercase">
                        {movie.quality || 'FHD'}
                    </span>
                </div>

                {/* Genre Chips */}
                <div className="flex flex-wrap gap-2 px-1">
                    {movie.genres?.map((genre: string, index: number) => (
                        <span
                            key={genre}
                            className={`
                                px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm transition-all
                                ${index === 0
                                    ? 'bg-white/10 border border-white/20 text-white shadow-[0_0_10px_rgba(255,255,255,0.1)]'
                                    : 'bg-zinc-900/50 border border-white/5 text-zinc-400'
                                }
                            `}
                        >
                            {genre}
                        </span>
                    ))}
                </div>

                {/* Description Info Section at the bottom */}
                <div className="mt-8 pt-6 border-t border-white/5">
                    <h2 className="text-white text-[11px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-2">Mô tả phim</h2>
                    {movie.description ? (
                        <ExpandableText
                            content={movie.description}
                            className="text-zinc-400 text-sm leading-relaxed"
                            maxLines={3}
                        />
                    ) : (
                        <p className="text-zinc-600 text-xs italic">Chưa có tóm tắt chi tiết cho bộ phim này.</p>
                    )}
                </div>
            </div>
        </div>
    );
}
