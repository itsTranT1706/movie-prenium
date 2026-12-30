'use client';

import { useState, useRef } from 'react';
import { Heart, Bell, Users, Pen, Loader2, Flag } from 'lucide-react';
import { toast } from 'sonner';
import { MobileWatchPlayer } from './MobileWatchPlayer';
import type { ExclusiveSource } from '@/features/watch/lib/play-exclusive';
import type { SubtitleOption } from '@/features/watch/lib/subtitle-choice';
import { MobileWatchContent } from './MobileWatchContent';
import { NavigationLink, ExpandableText } from '@/shared/components/ui';
import { useFavorite } from '@/shared/hooks/use-favorite';
import { motion } from 'framer-motion';
import { PlayerActions } from '@/features/watch/components/hls-video-player';
import { ReportMovieModal } from '@/features/watch/components/report-movie-modal';
import { MobileIntroTimelinePanel } from './MobileIntroTimelinePanel';
import { ageLabel, allScores } from '@/shared/lib/film-info';
import { FilmInfoLines } from '@/shared/components/ui/movie-meta-badges';
import { ScoreName } from '@/shared/components/ui/score-name';

interface MobileWatchLayoutProps {
    movie: any;
    seasons: any[];
    currentServerId?: string;
    currentEpisodeId?: string;
    currentEpisodeExternalId?: string;
    videoUrl: string;
    m3u8Url?: string;
    exclusive?: ExclusiveSource;
    embedUrl?: string;
    dbSubtitles?: SubtitleOption[];
}

export function MobileWatchLayout({
    movie,
    seasons,
    currentServerId,
    currentEpisodeId,
    currentEpisodeExternalId,
    videoUrl,
    m3u8Url,
    exclusive,
    embedUrl,
    dbSubtitles,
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
    const playerActionsRef = useRef<PlayerActions | null>(null);
    const [isIntroTimelineOpen, setIsIntroTimelineOpen] = useState(false);
    const episodeNumber = seasons?.flatMap((s: any) => s.episodes || []).find((ep: any) => ep.id === currentEpisodeId)?.number;

    return (
        <div className="flex flex-col min-h-screen bg-[#0a0a0a] pb-24">
            {/* Player Section */}
            <MobileWatchPlayer
                videoUrl={videoUrl}
                m3u8Url={m3u8Url}
                exclusive={exclusive}
                embedUrl={embedUrl}
                title={movie.title}
                posterUrl={movie.backdropUrl || movie.posterUrl}
                movieId={movie.id}
                mediaType={movie.mediaType}
                dbSubtitles={dbSubtitles}
                seasons={seasons}
                currentServerId={currentServerId}
                currentEpisodeId={currentEpisodeId}
                playerActions={playerActionsRef}
            />

            {/* Episode List & Server Selectors - Now at the top below player */}
            <div className="pb-2">
                <MobileWatchContent
                    movie={movie}
                    seasons={seasons}
                    currentSeasonId={currentServerId}
                    currentEpisodeId={currentEpisodeId}
                />
            </div>

            {/* Action Tabs & Movie Info Section */}
            <div className="px-4 pt-4 pb-2">

                {/* Mobile Intro Timeline Panel (above action tabs) */}
                <MobileIntroTimelinePanel
                    isOpen={isIntroTimelineOpen}
                    onClose={() => setIsIntroTimelineOpen(false)}
                    movieId={movie?.id}
                    episodeNumber={episodeNumber}
                    playerActionsRef={playerActionsRef}
                />

                {/* Netflix-style Action Tabs Row */}
                <div className="flex items-center border-b border-white/5 mb-6">
                    {/* Favorite (Yêu thích) Tab */}
                    <button
                        onClick={toggleFavorite}
                        className={`flex-1 flex flex-col items-center gap-1.5 py-3 transition-all outline-none relative ${
                            isFavorite ? 'text-white' : 'text-zinc-500'
                        }`}
                        disabled={isLoadingFavorite}
                    >
                        {isLoadingFavorite ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                            <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
                        )}
                        <span className="text-[10px] font-black uppercase tracking-wider">
                            Yêu thích
                        </span>
                        {isFavorite && (
                            <motion.div 
                                layoutId="activeTab"
                                className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-600"
                            />
                        )}
                    </button>

                    {/* Notification Bell Tab */}
                    {isTVSeries && (
                        <button
                            onClick={toggleNotification}
                            className={`flex-1 flex flex-col items-center gap-1.5 py-3 transition-all outline-none relative ${
                                notifyOnNewEpisode ? 'text-white' : 'text-zinc-500'
                            }`}
                            disabled={isLoadingNotify}
                        >
                            {isLoadingNotify ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <Bell className={`w-5 h-5 ${notifyOnNewEpisode ? 'fill-current' : ''}`} />
                            )}
                            <span className="text-[10px] font-black uppercase tracking-wider">
                                Nhận tin
                            </span>
                            {notifyOnNewEpisode && (
                                <motion.div 
                                    layoutId="activeTab"
                                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-red-600"
                                />
                            )}
                        </button>
                    )}

                    {/* Watch Together Tab */}
                    <NavigationLink
                        href="/watch-together"
                        className="flex-1 flex flex-col items-center gap-1.5 py-3 text-zinc-500 hover:text-white transition-all outline-none relative"
                    >
                        <Users className="w-5 h-5" />
                        <span className="text-[10px] font-black uppercase tracking-wider">
                            Xem chung
                        </span>
                    </NavigationLink>

                    {/* Contribute Skip Intro Tab */}
                    <button
                        onClick={() => setIsIntroTimelineOpen(prev => !prev)}
                        className={`flex-1 flex flex-col items-center gap-1.5 py-3 transition-all outline-none relative cursor-pointer ${
                            isIntroTimelineOpen ? 'text-white' : 'text-zinc-500 hover:text-white'
                        }`}
                    >
                        <Pen className="w-5 h-5" />
                        <span className="text-[10px] font-black uppercase tracking-wider">
                            Góp ý
                        </span>
                        {isIntroTimelineOpen && (
                            <motion.div
                                layoutId="activeTab"
                                className="absolute bottom-0 left-0 right-0 h-0.5 bg-white"
                            />
                        )}
                    </button>

                    {/* Report Tab */}
                    <ReportMovieModal
                        movieId={movie?.id}
                        movieTitle={movie?.title}
                        episodeId={currentEpisodeExternalId || currentEpisodeId}
                        trigger={
                            <button className="flex-1 flex flex-col items-center gap-1.5 py-3 text-zinc-500 hover:text-red-500 transition-all outline-none relative cursor-pointer">
                                <Flag className="w-5 h-5" />
                                <span className="text-[10px] font-black uppercase tracking-wider">
                                    Báo lỗi
                                </span>
                            </button>
                        }
                    />
                </div>

                <div className="flex justify-start">
                    <img 
                        src="/logo-phephim-remake.webp" 
                        alt="PhePhim Logo" 
                        className="h-20 w-auto object-contain -ml-5 filter drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
                    />
                </div>
                <h1 className="text-2xl font-black text-white mb-4 leading-tight -mt-4 relative z-10">{movie.title}</h1>
            </div>

            {/* Additional Metadata Section */}
            <div className="px-4 pb-6">
                {/* Metadata Badges Hierarchy */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-400 mb-4 px-1">
                    {allScores(movie).map(({ source, value }) => (
                        <span key={source} className="flex items-center gap-1 text-[#f5c518] font-black">
                            {movie.isExclusive ? <><ScoreName source={source} value={value} isExclusive className={source === 'TMDB' ? 'h-2' : 'h-3.5'} /> {value}</> : <>★ {value} {source}</>}
                        </span>
                    ))}
                    {movie.isExclusive && ageLabel(movie) && <span className="px-1.5 py-0.5 border border-zinc-500 rounded text-zinc-200 font-bold">{ageLabel(movie)}</span>}
                    <span>{movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : (movie.year || '2026')}</span>
                    {movie.duration && <span>{movie.duration} phút</span>}
                    <span className="px-1.5 py-0.5 border border-zinc-700 bg-zinc-900/50 rounded text-[9px] text-zinc-300 font-bold tracking-widest uppercase">
                        {movie.quality || 'FHD'}
                    </span>
                </div>

                <FilmInfoLines info={movie.info} className="mb-4 px-1" />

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
