'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2, Trash2, Globe, Lock, Share2, Download } from 'lucide-react';
import { apiClient } from '@/shared/lib/api/client';
import { NavigationLink } from '@/shared/components/ui';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/shared/components/ui/pagination';
import { downloadCollectionAsImage } from './downloadCollectionCanvas';
import { useAuth } from '@/features/auth';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';

interface WatchlistDetailModalProps {
    watchlistId: string;
    onClose: () => void;
}

export function WatchlistDetailModal({ watchlistId, onClose }: WatchlistDetailModalProps) {
    const queryClient = useQueryClient();
    const { user } = useAuth();
    const [page, setPage] = useState(1);
    const [layoutMode, setLayoutMode] = useState<'square' | 'vertical'>('square');
    const [isDownloading, setIsDownloading] = useState(false);
    const limit = 10; // Show exactly 10 movies per page inside modal for the custom layout

    // Fetch watchlist details
    const { data: detailData, isLoading } = useQuery({
        queryKey: ['watchlist-detail', watchlistId, page],
        queryFn: () => apiClient.getWatchlistDetails(watchlistId, page, limit),
    });

    const watchlist = detailData?.data?.watchlist;
    const movies = detailData?.data?.movies || [];
    const totalMovies = detailData?.data?.totalMovies || 0;
    const totalPages = Math.ceil(totalMovies / limit);

    // Remove movie mutation
    const removeMovieMutation = useMutation({
        mutationFn: (movieId: string) => apiClient.removeMovieFromWatchlist(watchlistId, movieId),
        onSuccess: (res) => {
            if (res.success) {
                toast.success('Đã xóa phim khỏi danh sách.');
                queryClient.invalidateQueries({ queryKey: ['watchlist-detail', watchlistId] });
            } else {
                toast.error(res.error || 'Lỗi khi xóa phim.');
            }
        },
    });

    const copyShareLink = () => {
        const link = `${window.location.origin}/watchlist/${watchlistId}`;
        navigator.clipboard.writeText(link);
        toast.success('Đã copy link chia sẻ danh sách!');
    };

    const handleDownload = async () => {
        if (!watchlist) return;
        setIsDownloading(true);
        const loadingToast = toast.loading('Đang xử lý hình ảnh bộ sưu tập...');
        try {
            await downloadCollectionAsImage(watchlist.name, movies, layoutMode, user || undefined);
            toast.success('Đã tải xuống bộ sưu tập của bạn!', { id: loadingToast });
        } catch (error) {
            console.error(error);
            toast.error('Lỗi khi tải bộ sưu tập. Vui lòng thử lại.', { id: loadingToast });
        } finally {
            setIsDownloading(false);
        }
    };

    // Fill slots with empty placeholders to always have 10 cards
    const filledSlots: any[] = [...movies];
    if (!isLoading && movies.length > 0) {
        while (filledSlots.length < limit) {
            filledSlots.push({ id: `empty-${filledSlots.length}`, isEmpty: true });
        }
    }

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
            <div className="bg-[#0e0e0e] border border-white/10 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col animate-in scale-in duration-350">
                   {/* Header/Cover block */}
                <div className="relative p-4 sm:p-6 border-b border-white/5 bg-gradient-to-r from-zinc-950/20 to-black/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    {isLoading ? (
                        <div className="flex items-center gap-3 py-4">
                            <Loader2 className="w-5 h-5 animate-spin text-white" />
                            <span className="text-zinc-400 text-sm">Đang tải...</span>
                        </div>
                    ) : (
                        <>
                            <div className="space-y-1 flex-1 w-full">
                                <div className="flex items-center gap-2 text-zinc-400">
                                    <h3 className="text-base sm:text-xl font-extrabold text-white tracking-tight leading-tight truncate">
                                        {watchlist?.name}
                                    </h3>
                                    <div className="flex-shrink-0">
                                         {watchlist?.isPublic ? (
                                              <span title="Công khai"><Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500" /></span>
                                         ) : (
                                              <span title="Riêng tư"><Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-zinc-500" /></span>
                                         )}
                                     </div>
                                </div>
                                <p className="text-[11px] sm:text-xs text-zinc-400 line-clamp-2">
                                    {watchlist?.description || 'Không có mô tả.'}
                                </p>
                            </div>
                            
                            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                                {!isLoading && movies.length > 0 && (
                                    <button
                                        onClick={handleDownload}
                                        disabled={isDownloading}
                                        className="flex items-center gap-1.5 bg-white hover:bg-[#e6e6e6] disabled:bg-white/50 active:scale-95 text-black font-bold text-[10px] sm:text-xs px-3 sm:px-4 py-2 rounded transition-all duration-200"
                                    >
                                        {isDownloading ? (
                                            <Loader2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 animate-spin text-black" />
                                        ) : (
                                            <Download className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-black" />
                                        )}
                                        <span className="hidden sm:inline">Tải xuống</span>
                                        <span className="sm:hidden">Lưu ảnh</span>
                                    </button>
                                )}
                                {watchlist?.isPublic && (
                                    <button
                                        onClick={copyShareLink}
                                        className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 text-white font-semibold text-[10px] sm:text-xs px-2.5 sm:px-3 py-2 rounded-lg transition-colors border border-white/15"
                                    >
                                        <Share2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                        <span className="hidden sm:inline">Chia sẻ</span>
                                    </button>
                                )}
                                <button
                                    onClick={onClose}
                                    className="bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white rounded-lg p-2 transition-colors border border-white/10"
                                >
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </>
                    )}
                </div>

                {/* Content body */}
                <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-4 scrollbar-thin">
                    {/* Mode Toggle Pill */}
                    {!isLoading && movies.length > 0 && (
                        <div className="flex justify-center mb-2">
                            <div className="inline-flex items-center bg-white/5 border border-white/10 rounded-full p-1">
                                <button
                                    onClick={() => setLayoutMode('square')}
                                    className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                                        layoutMode === 'square'
                                            ? 'bg-white text-black shadow'
                                            : 'text-zinc-400 hover:text-white'
                                    }`}
                                >
                                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                        <rect x="3" y="3" width="18" height="18" rx="2" />
                                    </svg>
                                    <span>Square</span>
                                </button>
                                <button
                                    onClick={() => setLayoutMode('vertical')}
                                    className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                                        layoutMode === 'vertical'
                                            ? 'bg-white text-black shadow'
                                            : 'text-zinc-400 hover:text-white'
                                    }`}
                                >
                                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                                        <rect x="6" y="3" width="12" height="18" rx="2" />
                                    </svg>
                                    <span>Vertical</span>
                                </button>
                            </div>
                        </div>
                    )}

                    {isLoading ? (
                        <div className="flex items-center justify-center py-20">
                            <Loader2 className="w-8 h-8 animate-spin text-white" />
                        </div>
                    ) : movies.length === 0 ? (
                        <div className="text-center py-16 text-zinc-500 text-sm">
                            Danh sách này hiện chưa có bộ phim nào.
                        </div>
                    ) : layoutMode === 'square' ? (
                        /* SQUARE LAYOUT (Responsive columns) */
                        <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2 md:gap-3 pt-8 max-w-2xl mx-auto px-2">
                            {filledSlots.map((item: any, index: number) => {
                                const isFirst = index === 0;
                                const formattedNum = String(index + 1).padStart(2, '0');

                                // Empty slot placeholder
                                if (item.isEmpty) {
                                    return (
                                        <div
                                            key={item.id}
                                            className={`group relative flex flex-col ${
                                                isFirst
                                                    ? 'col-span-2 sm:col-span-3 row-span-2 sm:row-span-3 pt-6 md:pt-8'
                                                    : 'col-span-1 pt-6 md:pt-8'
                                            }`}
                                        >
                                            {/* Large Bold Number Badge (At the top, behind card's top edge) */}
                                            <div className={`absolute left-0 z-10 font-black text-white/20 select-none pointer-events-none tracking-tighter leading-none ${
                                                isFirst 
                                                    ? '-top-6 md:-top-8 text-[48px] sm:text-[60px] md:text-[75px]' 
                                                    : '-top-1 md:-top-2 text-[24px] sm:text-[32px] md:text-[42px]'
                                            }`}>
                                                {formattedNum}
                                            </div>

                                            {/* Empty Dotted Card (Flat, overlaps only bottom of the number) */}
                                            <div className="relative z-20 flex-1 aspect-[2/3] bg-white/[0.02] border border-dashed border-white/10 rounded flex items-center justify-center -mt-1 md:-mt-2">
                                                <span className="text-[8px] md:text-[10px] text-zinc-700 font-medium tracking-wide">Trống</span>
                                            </div>
                                        </div>
                                    );
                                }

                                const movie = item.movie;
                                if (!movie) return null;

                                return (
                                    <div
                                        key={item.id}
                                        className={`group relative flex flex-col ${
                                            isFirst
                                                ? 'col-span-2 sm:col-span-3 row-span-2 sm:row-span-3 pt-6 md:pt-8'
                                                : 'col-span-1 pt-6 md:pt-8'
                                        }`}
                                    >
                                        {/* Large Bold Number Badge (At the top, behind card's top edge) */}
                                        <div className={`absolute left-0 z-10 font-black text-white select-none pointer-events-none tracking-tighter leading-none ${
                                            isFirst 
                                                ? '-top-6 md:-top-8 text-[48px] sm:text-[60px] md:text-[75px]' 
                                                : '-top-1 md:-top-2 text-[24px] sm:text-[32px] md:text-[42px]'
                                        }`}>
                                            {formattedNum}
                                        </div>

                                        {/* Poster Image (Flat, overlaps only the feet/bottom of the number) */}
                                        <div className="relative z-20 flex-1 aspect-[2/3] bg-zinc-900/50 rounded overflow-hidden border border-white/10 shadow-lg -mt-1 md:-mt-2">
                                            {movie.posterUrl ? (
                                                <img
                                                    src={movie.posterUrl.startsWith('/') ? `https://image.tmdb.org/t/p/w342${movie.posterUrl}` : movie.posterUrl}
                                                    alt={movie.title}
                                                    className="w-full h-full object-cover"
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-[10px] text-zinc-650">
                                                    No Image
                                                </div>
                                            )}
                                            
                                            {/* Hover info overlay with delete button and play link */}
                                            <div className="absolute inset-0 bg-black/60 flex flex-col justify-between p-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                                <div className="flex justify-end">
                                                    <button
                                                        onClick={() => removeMovieMutation.mutate(movie.id)}
                                                        disabled={removeMovieMutation.isPending}
                                                        className="p-1 rounded-full bg-black/60 hover:bg-black/90 text-zinc-400 hover:text-white transition-all backdrop-blur-sm z-25 pointer-events-auto"
                                                        title="Xóa khỏi danh sách"
                                                    >
                                                        {removeMovieMutation.isPending ? (
                                                            <Loader2 className="w-3 h-3 animate-spin" />
                                                        ) : (
                                                            <Trash2 className="w-3 h-3" />
                                                        )}
                                                    </button>
                                                </div>
                                                <NavigationLink
                                                    href={`/movies/${movie.slug || getWatchUrlId(movie as any)}`}
                                                    className="pointer-events-auto w-full text-center bg-white text-black text-[9px] md:text-[10px] font-bold py-1 rounded hover:bg-zinc-200 transition-colors"
                                                >
                                                    Xem phim
                                                </NavigationLink>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        /* VERTICAL LAYOUT (3 columns) */
                        <div className="grid grid-cols-3 gap-2 md:gap-3 pt-8 max-w-[290px] mx-auto px-2">
                            {filledSlots.map((item: any, index: number) => {
                                const isFirst = index === 0;
                                const formattedNum = String(index + 1).padStart(2, '0');

                                // Empty slot placeholder
                                if (item.isEmpty) {
                                    return (
                                        <div
                                            key={item.id}
                                            className={`group relative flex flex-col ${
                                                isFirst
                                                    ? 'col-span-3 pt-6 md:pt-8'
                                                    : 'col-span-1 pt-6 md:pt-8'
                                            }`}
                                        >
                                            {/* Large Bold Number Badge (At the top, behind card's top edge) */}
                                            <div className={`absolute left-0 z-10 font-black text-white/20 select-none pointer-events-none tracking-tighter leading-none ${
                                                isFirst 
                                                    ? '-top-5 md:-top-7 text-[50px] md:text-[60px]' 
                                                    : '-top-1 md:-top-1.5 text-[26px] md:text-[34px]'
                                            }`}>
                                                {formattedNum}
                                            </div>

                                            {/* Empty Dotted Card (Flat, overlaps only bottom of the number) */}
                                            <div className={`relative z-20 flex-1 bg-white/[0.02] border border-dashed border-white/10 rounded flex items-center justify-center -mt-1 md:-mt-2 ${
                                                isFirst ? 'aspect-video' : 'aspect-[2/3]'
                                            }`}>
                                                <span className="text-[9px] md:text-[10px] text-zinc-700 font-medium tracking-wide">Trống</span>
                                            </div>
                                        </div>
                                    );
                                }

                                const movie = item.movie;
                                if (!movie) return null;

                                return (
                                    <div
                                        key={item.id}
                                        className={`group relative flex flex-col ${
                                            isFirst
                                                ? 'col-span-3 pt-6 md:pt-8'
                                                : 'col-span-1 pt-6 md:pt-8'
                                        }`}
                                    >
                                        {/* Large Bold Number Badge (At the top, behind card's top edge) */}
                                        <div className={`absolute left-0 z-10 font-black text-white select-none pointer-events-none tracking-tighter leading-none ${
                                            isFirst 
                                                ? '-top-5 md:-top-7 text-[50px] md:text-[60px]' 
                                                : '-top-1 md:-top-1.5 text-[26px] md:text-[34px]'
                                        }`}>
                                            {formattedNum}
                                        </div>

                                        {/* Poster/Backdrop Image (Flat, overlaps only the feet/bottom of the number) */}
                                        <div className={`relative z-20 flex-1 bg-zinc-900/50 rounded overflow-hidden border border-white/10 shadow-lg -mt-1 md:-mt-2 ${
                                            isFirst ? 'aspect-video' : 'aspect-[2/3]'
                                        }`}>
                                            {isFirst ? (
                                                /* Horizontal Backdrop image for Card 01 */
                                                (movie.backdropUrl || movie.posterUrl) ? (
                                                    <img
                                                        src={(movie.backdropUrl || movie.posterUrl).startsWith('/') ? `https://image.tmdb.org/t/p/w500${movie.backdropUrl || movie.posterUrl}` : (movie.backdropUrl || movie.posterUrl)}
                                                        alt={movie.title}
                                                        className="w-full h-full object-cover"
                                                        loading="lazy"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-[10px] text-zinc-650">
                                                        No Image
                                                    </div>
                                                )
                                            ) : (
                                                /* Standard Poster image for Cards 02-10 */
                                                movie.posterUrl ? (
                                                    <img
                                                        src={movie.posterUrl.startsWith('/') ? `https://image.tmdb.org/t/p/w342${movie.posterUrl}` : movie.posterUrl}
                                                        alt={movie.title}
                                                        className="w-full h-full object-cover"
                                                        loading="lazy"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-[10px] text-zinc-650">
                                                        No Image
                                                    </div>
                                                )
                                            )}
                                            
                                            {/* Hover info overlay with delete button and play link */}
                                            <div className="absolute inset-0 bg-black/60 flex flex-col justify-between p-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                                <div className="flex justify-end">
                                                    <button
                                                        onClick={() => removeMovieMutation.mutate(movie.id)}
                                                        disabled={removeMovieMutation.isPending}
                                                        className="p-1 rounded-full bg-black/60 hover:bg-black/90 text-zinc-400 hover:text-white transition-all backdrop-blur-sm z-25 pointer-events-auto"
                                                        title="Xóa khỏi danh sách"
                                                    >
                                                        {removeMovieMutation.isPending ? (
                                                            <Loader2 className="w-3 h-3 animate-spin" />
                                                        ) : (
                                                            <Trash2 className="w-3 h-3" />
                                                        )}
                                                    </button>
                                                </div>
                                                <NavigationLink
                                                    href={`/movies/${movie.slug || getWatchUrlId(movie as any)}`}
                                                    className="pointer-events-auto w-full text-center bg-white text-black text-[9px] md:text-[10px] font-bold py-1 rounded hover:bg-zinc-200 transition-colors"
                                                >
                                                    Xem phim
                                                </NavigationLink>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Footer/Pagination */}
                {!isLoading && totalPages > 1 && (
                    <div className="border-t border-white/5 px-6 py-4 bg-black/40 flex justify-center">
                        <Pagination>
                            <PaginationContent>
                                <PaginationItem>
                                    <PaginationPrevious
                                        href="#"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            if (page > 1) setPage(page - 1);
                                        }}
                                    />
                                </PaginationItem>
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                                    <PaginationItem key={p}>
                                        <PaginationLink
                                            href="#"
                                            isActive={page === p}
                                            onClick={(e) => {
                                                e.preventDefault();
                                                setPage(p);
                                            }}
                                        >
                                            {p}
                                        </PaginationLink>
                                    </PaginationItem>
                                ))}
                                <PaginationItem>
                                    <PaginationNext
                                        href="#"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            if (page < totalPages) setPage(page + 1);
                                        }}
                                    />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </div>
                )}
            </div>
        </div>
    );
}
