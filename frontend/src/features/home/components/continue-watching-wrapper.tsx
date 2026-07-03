'use client';

import { useState, useEffect } from 'react';
import { ChevronRight, Trash2, X } from 'lucide-react';
import { PlayIcon } from '@/shared/components/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { NavigationLink, ViewAllLink, CinematicFallback } from '@/shared/components/ui';
import { useAuth } from '@/features/auth';
import { apiClient } from '@/shared/lib/api';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';

interface ContinueWatchingImageProps {
    src?: string;
    alt: string;
}

function ContinueWatchingImage({ src, alt }: ContinueWatchingImageProps) {
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState(false);

    if (!src || error) {
        return <CinematicFallback title={alt} variant="backdrop" />;
    }

    return (
        <>
            {!loaded && (
                <div className="absolute inset-0 bg-gradient-to-br from-gray-700 via-gray-800 to-gray-700 animate-pulse">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent" />
                </div>
            )}
            <img
                src={src}
                alt={alt}
                className={`absolute inset-0 w-full h-full object-cover transition-all duration-300 group-hover:scale-105 ${
                    loaded ? 'opacity-100' : 'opacity-0'
                }`}
                loading="lazy"
                onLoad={() => setLoaded(true)}
                onError={() => setError(true)}
            />
        </>
    );
}

/**
 * Format server name to friendly Vietnamese label
 * Example: "#Hà Nội (Vietsub)" -> "Vietsub"
 */
function formatServerName(serverName?: string): string | undefined {
    if (!serverName) return undefined;

    const name = serverName.toLowerCase();

    // Check for subtitle types in the server name
    if (name.includes('vietsub') || name.includes('viet sub')) return 'Vietsub';
    if (name.includes('thuyết minh') || name.includes('thuyet minh')) return 'Thuyết minh';
    if (name.includes('lồng tiếng') || name.includes('long tieng')) return 'Lồng tiếng';
    if (name.includes('engsub') || name.includes('eng sub')) return 'Engsub';
    if (name.includes('raw')) return 'Raw';

    // If contains server + number only (like "server1"), hide it
    if (/^server\s*\d+$/i.test(name.trim())) {
        return undefined;
    }

    // Try to extract text in parentheses like "(Vietsub)" or "(Thuyết minh)"
    const parenMatch = serverName.match(/\(([^)]+)\)/);
    if (parenMatch) {
        return parenMatch[1]; // Return content inside parentheses
    }

    // Return original with first letter capitalized
    return serverName.charAt(0).toUpperCase() + serverName.slice(1);
}

/**
 * Format seconds into friendly hours/minutes string
 * Example: 3960s -> 66m -> "1h 06m"
 * Example: 1150s -> 19m -> "19m"
 */
function formatTime(seconds?: number): string {
    if (seconds === undefined || seconds === null) return '0m';
    const totalMinutes = Math.round(seconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours > 0) {
        return `${hours}h ${minutes.toString().padStart(2, '0')}m`;
    }
    return `${minutes}m`;
}

/**
 * ContinueWatchingWrapper - Client Component
 * Fetches continue watching data and renders the section
 */
export function ContinueWatchingWrapper() {
    const { isAuthenticated } = useAuth();
    const queryClient = useQueryClient();

    // Query to fetch continue watching list
    const { data: items = [], isLoading } = useQuery<any[]>({
        queryKey: ['continue-watching'],
        queryFn: async () => {
            const data = await apiClient.getContinueWatching(10);
            console.log('🎬 [ContinueWatching] Raw data:', data);
            data?.forEach((item: any) => {
                console.log(`Item: ${item.movie?.title}`, {
                    serverName: item.serverName,
                    serverDisplayName: item.serverDisplayName,
                    formatted: formatServerName(item.serverName)
                });
            });
            return data || [];
        },
        enabled: isAuthenticated,
        staleTime: 5000,
    });

    // Mutation to remove item from history
    const removeMutation = useMutation({
        mutationFn: (movieId: string) => apiClient.removeWatchHistory(movieId),
        onMutate: async (movieId) => {
            await queryClient.cancelQueries({ queryKey: ['continue-watching'] });
            const previousItems = queryClient.getQueryData<any[]>(['continue-watching']) || [];
            queryClient.setQueryData(['continue-watching'], (prev: any[] | undefined) => {
                return (prev || []).filter(i => i.movie?.id !== movieId);
            });
            return { previousItems };
        },
        onError: (err, movieId, context) => {
            if (context) {
                queryClient.setQueryData(['continue-watching'], context.previousItems);
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['continue-watching'] });
        }
    });

    const handleRemove = (movieId: string) => {
        removeMutation.mutate(movieId);
    };

    // Don't render if not logged in or no items
    if (!isAuthenticated || (!isLoading && items.length === 0)) {
        return null;
    }

    // Loading skeleton
    if (isLoading) {
        return (
            <section className="py-4 lg:py-5">
                <div className="w-full px-4 md:px-12 lg:px-16 2xl:px-12">
                    <div className="flex justify-between items-center mb-3">
                        <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-extrabold text-white flex items-center gap-3 uppercase tracking-widest border-l-4 border-[#ff2020] pl-4 shadow-black drop-shadow-lg leading-tight">
                            <PlayIcon size={24} className="text-red-600" />
                            <span>Continue Watching</span>
                        </h2>
                    </div>
                    <div className="flex gap-3 lg:gap-4 overflow-x-auto scrollbar-hide pb-2">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="flex-shrink-0 w-[180px] sm:w-[220px] lg:w-[260px] 2xl:w-[320px]">
                                <div className="aspect-video rounded-md bg-gray-800 animate-pulse" />
                                <div className="mt-2 h-4 bg-gray-800 rounded animate-pulse w-3/4" />
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className="py-4 lg:py-5">
            <div className="w-full px-4 md:px-12 lg:px-16 2xl:px-12">
                {/* Header */}
                <div className="flex justify-start items-center mb-3">
                    <h2 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-extrabold text-white flex items-center gap-3 uppercase tracking-widest border-l-4 border-[#ff2020] pl-4 shadow-black drop-shadow-lg mr-4 leading-tight">
                        <span>tiếp tục xem đi bồ</span>
                    </h2>
                    <ViewAllLink 
                        href="/profile?tab=continue-watching" 
                        label="Xem tất cả"
                    />
                </div>

                {/* Scrollable Row */}
                <div className="relative -mx-4 md:-mx-12 lg:-mx-16 2xl:-mx-12">
                    <div className="flex gap-3 lg:gap-4 overflow-x-auto scrollbar-hide px-4 md:px-12 lg:px-16 2xl:px-12 pb-2">
                        {items.map((item) => {
                            // VISIBLE DEBUG INDICATOR
                            // if (process.env.NODE_ENV === 'development') {
                            //    console.error('🐛 [DEBUG ITEM]', item);
                            // }

                            const movie = item.movie;
                            if (!movie) return null;

                            const watchId = getWatchUrlId(movie);
                            if (!watchId) return null; // Fallback for invalid items

                            const movieLink = watchId;
                            const episodeInfo = item.episodeNumber ? `Tập ${item.episodeNumber}` : undefined;
                            const friendlyServerName = item.serverDisplayName || formatServerName(item.serverName);

                            // Debug log for this specific item
                            // console.log(`render item ${movie.title}:`, { friendlyServerName, serverDisplayName: item.serverDisplayName, serverName: item.serverName });

                            const showServerName = friendlyServerName && friendlyServerName.trim().length > 0;

                            return (
                                <div
                                    key={item.id || movie.id}
                                    className="group relative flex-shrink-0 w-[180px] sm:w-[220px] lg:w-[260px] 2xl:w-[320px]"
                                >
                                    <NavigationLink href={`/watch/${movieLink}${item.serverName ? `?server=${encodeURIComponent(item.serverName || '')}` : ''}${item.episodeNumber ? `${item.serverName ? '&' : '?'}episode=e${item.episodeNumber}` : ''}${item.serverName || item.episodeNumber ? '&' : '?'}resume=true`}>
                                        {/* Thumbnail */}
                                        <div className="relative aspect-video overflow-hidden rounded-md bg-zinc-950 ring-1 ring-white/5">
                                            <ContinueWatchingImage 
                                                src={movie.backdropUrl || movie.posterUrl}
                                                alt={movie.title}
                                            />
                                        </div>
                                    </NavigationLink>

                                    {/* Remove button */}
                                    <button
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            handleRemove(movie.id);
                                        }}
                                        className="absolute top-2.5 right-2.5 z-30 w-7 h-7 bg-white hover:bg-neutral-100 text-black rounded-md flex items-center justify-center shadow-md transition-all hover:scale-105 active:scale-90 cursor-pointer"
                                        title="Xóa khỏi danh sách"
                                    >
                                        <X className="w-3.5 h-3.5" strokeWidth={3} />
                                    </button>

                                    {/* Progress Bar - Separated */}
                                    <div className="mt-2.5 w-full h-[4px] bg-zinc-700/50 rounded-full overflow-hidden">
                                        <div 
                                            className="h-full bg-zinc-400 rounded-full transition-all duration-300" 
                                            style={{ width: `${(item.duration ?? 0) > 0 ? Math.min(100, Math.max(0, ((item.watchedTime || 0) / item.duration) * 100)) : 0}%` }}
                                        />
                                    </div>

                                    {/* Info */}
                                    <div className="mt-2 px-0.5">
                                        <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-medium mb-0.5">
                                            {episodeInfo && <span>{episodeInfo}</span>}
                                            {(item.duration ?? 0) > 0 && (
                                                <>
                                                    {episodeInfo && <span>•</span>}
                                                    <span>{formatTime(item.watchedTime || 0)} / {formatTime(item.duration)}</span>
                                                </>
                                            )}
                                            {showServerName && (
                                                <>
                                                    {(episodeInfo || (item.duration > 0)) && <span>•</span>}
                                                    <span>{friendlyServerName}</span>
                                                </>
                                            )}
                                        </div>
                                        <h3 className="text-xs font-semibold text-white truncate group-hover:text-white transition-colors">
                                            {movie.title}
                                        </h3>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
}
