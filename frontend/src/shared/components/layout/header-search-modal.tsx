'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ChevronDown, X, Loader2 } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import MovieCard from '@/shared/components/ui/movie-card';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { useQuery } from '@tanstack/react-query';
import { useLoading } from '@/shared/contexts';

interface HeaderSearchModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function HeaderSearchModal({ isOpen, onClose }: HeaderSearchModalProps) {
    const router = useRouter();
    const { showLoading } = useLoading();

    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
    const searchInputRef = useRef<HTMLInputElement>(null);
    const searchContainerRef = useRef<HTMLDivElement>(null);

    // Debounce search query input
    useEffect(() => {
        if (!searchQuery.trim()) {
            setDebouncedSearchQuery('');
            return;
        }
        const id = setTimeout(() => setDebouncedSearchQuery(searchQuery), 500);
        return () => clearTimeout(id);
    }, [searchQuery]);

    // Focus input when modal opens
    useEffect(() => {
        if (isOpen && searchInputRef.current) {
            searchInputRef.current.focus();
        }
        if (!isOpen) {
            setSearchQuery('');
            setDebouncedSearchQuery('');
        }
    }, [isOpen]);

    // Close on ESC
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    const { data: moviesResponse, isLoading: isSearchingMovies } = useQuery({
        queryKey: ['movies', 'search-movies', debouncedSearchQuery],
        queryFn: () => apiClient.searchMovies(debouncedSearchQuery, 1, 4),
        enabled: !!debouncedSearchQuery.trim() && isOpen,
        staleTime: 5 * 60 * 1000,
    });

    const { data: actorsResponse, isLoading: isSearchingActors } = useQuery({
        queryKey: ['movies', 'search-actors', debouncedSearchQuery],
        queryFn: () => apiClient.searchActors(debouncedSearchQuery, 4),
        enabled: !!debouncedSearchQuery.trim() && isOpen,
        staleTime: 5 * 60 * 1000,
    });

    const { data: companiesResponse, isLoading: isSearchingCompanies } = useQuery({
        queryKey: ['movies', 'search-companies', debouncedSearchQuery],
        queryFn: () => apiClient.searchCompanies(debouncedSearchQuery, 4),
        enabled: !!debouncedSearchQuery.trim() && isOpen,
        staleTime: 5 * 60 * 1000,
    });

    const isSearching = isSearchingMovies || isSearchingActors || isSearchingCompanies;

    const searchResults = useMemo(() => ({
        movies: moviesResponse?.success && moviesResponse.data?.items ? moviesResponse.data.items.slice(0, 4) : [],
        actors: actorsResponse?.success && actorsResponse.data?.items ? actorsResponse.data.items : [],
        productionCompanies: companiesResponse?.success && companiesResponse.data?.items ? companiesResponse.data.items : [],
        totals: {
            movies: moviesResponse?.success && typeof moviesResponse.data?.total === 'number' ? moviesResponse.data.total : 0,
            actors: actorsResponse?.success && typeof actorsResponse.data?.total === 'number' ? actorsResponse.data.total : 0,
            productionCompanies: companiesResponse?.success && typeof companiesResponse.data?.total === 'number' ? companiesResponse.data.total : 0,
        },
    }), [moviesResponse, actorsResponse, companiesResponse]);

    const hasResults = useMemo(() =>
        searchResults.movies.length > 0 || searchResults.actors.length > 0 || searchResults.productionCompanies.length > 0,
        [searchResults]);

    const activeSectionsCount = useMemo(() =>
        [searchResults.movies.length > 0, searchResults.actors.length > 0, searchResults.productionCompanies.length > 0].filter(Boolean).length,
        [searchResults]);

    const isSingleSection = activeSectionsCount === 1;

    const handleViewAll = useCallback(() => {
        showLoading('skeleton');
        router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
        onClose();
    }, [searchQuery, router, onClose, showLoading]);

    const handleMovieClick = useCallback((movie: any) => {
        onClose();
        showLoading('fade');
        const identifier = getWatchUrlId(movie) || movie.slug || movie.id;
        router.push(`/movies/${identifier}`);
    }, [router, onClose, showLoading]);

    if (!isOpen) return null;

    return (
        <div
            ref={searchContainerRef}
            className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-2xl overflow-y-auto"
        >
            {/* Cinematic background */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
                <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-white/5 blur-[120px] rounded-full animate-pulse" style={{ animationDuration: '8s' }} />
                <div className="absolute -bottom-[10%] -right-[10%] w-[50%] h-[50%] bg-slate-500/5 blur-[120px] rounded-full animate-pulse" style={{ animationDuration: '10s' }} />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60%] h-[60%] bg-white/[0.02] blur-[150px] rounded-full" />
            </div>

            <div className="w-full h-full py-6 flex flex-col">
                <button onClick={onClose} className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white z-10">
                    <X className="w-6 h-6" />
                </button>

                {/* Search input */}
                <div className="w-full max-w-4xl mx-auto pt-12">
                    <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        {isSearching && (
                            <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 animate-spin" />
                        )}
                        <input
                            ref={searchInputRef}
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Tìm kiếm phim, diễn viên, nhà sản xuất..."
                            className="w-full pl-12 pr-12 py-4 bg-[#121214] border-2 border-white/20 rounded-lg text-white text-lg placeholder-zinc-500 focus:outline-none focus:border-white transition-all"
                        />
                    </div>
                </div>

                {/* Results */}
                <div className={`${isSingleSection ? 'max-w-4xl' : 'max-w-[1600px]'} mx-auto pt-8 px-4 sm:px-6 lg:px-8 w-full`}>
                    {searchQuery.trim() && (
                        <div className="mt-6">
                            {isSearching ? (
                                <div className="flex items-center justify-center py-12">
                                    <Loader2 className="w-8 h-8 text-white animate-spin" />
                                    <span className="ml-3 text-gray-400">Đang tìm kiếm...</span>
                                </div>
                            ) : hasResults ? (
                                <>
                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
                                        {/* Production Companies */}
                                        {(searchResults.productionCompanies.length > 0 || isSearchingCompanies) && (
                                            <div className={`${isSingleSection ? 'lg:col-span-12' : 'lg:col-span-3 border-b border-white/10 pb-8 lg:border-b-0 lg:pb-0 lg:pr-8'}`}>
                                                <h3 className="text-white/80 font-bold uppercase tracking-wider mb-4 text-sm flex items-center gap-2">
                                                    <div className="w-1 h-4 bg-red-600 rounded-full" />
                                                    Nhà sản xuất
                                                    {!isSearchingCompanies && (
                                                        <span className="text-white/50 font-normal text-xs ml-1">({searchResults.productionCompanies.length}/{searchResults.totals.productionCompanies})</span>
                                                    )}
                                                </h3>
                                                <div className={`grid gap-6 lg:gap-8 ${isSingleSection ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : 'grid-cols-2 lg:grid-cols-2'}`}>
                                                    {isSearchingCompanies ? (
                                                        Array.from({ length: 4 }).map((_, i) => (
                                                            <div key={i} className="flex flex-col items-center gap-2 animate-pulse">
                                                                <div className="w-16 h-16 lg:w-20 lg:h-20 rounded bg-white/5 shadow-md" />
                                                                <div className="w-16 h-3 bg-white/10 rounded" />
                                                            </div>
                                                        ))
                                                    ) : (
                                                        searchResults.productionCompanies.map((company: any) => (
                                                            <div key={company.id} className="flex flex-col items-center gap-2 cursor-pointer group">
                                                                <div className="w-16 h-16 lg:w-20 lg:h-20 rounded bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-md group-hover:scale-105 transition-transform">
                                                                    {company.logoUrl ? (
                                                                        <img src={company.logoUrl} alt={company.name} className="w-full h-full object-contain p-2" />
                                                                    ) : (
                                                                        <span className="text-black text-2xl font-black uppercase">{company.name.charAt(0)}</span>
                                                                    )}
                                                                </div>
                                                                <span className="text-white font-medium text-sm text-center line-clamp-2 group-hover:text-red-500 transition-colors">{company.name}</span>
                                                            </div>
                                                        ))
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {/* Movies */}
                                        {(searchResults.movies.length > 0 || isSearchingMovies) && (
                                            <div className={`${isSingleSection ? 'lg:col-span-12' : 'lg:col-span-6 border-b border-white/10 py-8 lg:border-y-0 lg:py-0 lg:border-x lg:border-white/10 lg:px-8'}`}>
                                                <h3 className="text-white/80 font-bold uppercase tracking-wider mb-4 text-sm flex items-center gap-2">
                                                    <div className="w-1 h-4 bg-red-600 rounded-full" />
                                                    Phim
                                                    {!isSearchingMovies && (
                                                        <span className="text-white/50 font-normal text-xs ml-1">({searchResults.movies.length}/{searchResults.totals.movies})</span>
                                                    )}
                                                </h3>
                                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                                                    {isSearchingMovies ? (
                                                        Array.from({ length: 4 }).map((_, i) => (
                                                            <div key={i} className="w-full flex flex-col gap-2 animate-pulse">
                                                                <div className="aspect-[2/3] w-full rounded bg-white/5" />
                                                                <div className="w-full h-4 bg-white/10 rounded" />
                                                                <div className="w-[60%] h-3 bg-white/5 rounded" />
                                                            </div>
                                                        ))
                                                    ) : (
                                                        searchResults.movies.map((movie: any, index: number) => (
                                                            <div
                                                                key={movie.id || movie.slug}
                                                                onClick={() => handleMovieClick(movie)}
                                                                className="w-full cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-transform duration-200"
                                                            >
                                                                <MovieCard
                                                                    movie={{
                                                                        id: movie.id,
                                                                        externalId: movie.externalId,
                                                                        title: movie.title,
                                                                        posterUrl: movie.posterUrl,
                                                                        backdropUrl: movie.backdropUrl,
                                                                        trailerUrl: movie.trailerUrl,
                                                                        rating: movie.rating,
                                                                        year: movie.releaseDate ? new Date(movie.releaseDate).getFullYear() : undefined,
                                                                        quality: movie.quality,
                                                                        genres: movie.genres,
                                                                        lang: movie.lang,
                                                                        episodeCurrent: movie.episodeCurrent,
                                                                        originalTitle: movie.originalTitle,
                                                                        mediaType: movie.mediaType,
                                                                        ageRating: movie.ageRating,
                                                                    }}
                                                                    enablePreview={false}
                                                                    priority={index < 4}
                                                                />
                                                            </div>
                                                        ))
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {/* Actors */}
                                        {(searchResults.actors.length > 0 || isSearchingActors) && (
                                            <div className={`${isSingleSection ? 'lg:col-span-12' : 'lg:col-span-3 pt-8 lg:pt-0 lg:pl-8'}`}>
                                                <h3 className="text-white/80 font-bold uppercase tracking-wider mb-4 text-sm flex items-center gap-2">
                                                    <div className="w-1 h-4 bg-red-600 rounded-full" />
                                                    Diễn viên
                                                    {!isSearchingActors && (
                                                        <span className="text-white/50 font-normal text-xs ml-1">({searchResults.actors.length}/{searchResults.totals.actors})</span>
                                                    )}
                                                </h3>
                                                <div className={`grid gap-6 lg:gap-8 ${isSingleSection ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : 'grid-cols-2 lg:grid-cols-2'}`}>
                                                    {isSearchingActors ? (
                                                        Array.from({ length: 4 }).map((_, i) => (
                                                            <div key={i} className="flex flex-col items-center gap-2 animate-pulse">
                                                                <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-full bg-white/5 shadow-md" />
                                                                <div className="w-16 h-3 bg-white/10 rounded" />
                                                            </div>
                                                        ))
                                                    ) : (
                                                        searchResults.actors.map((actor: any) => (
                                                            <div key={actor.id} className="flex flex-col items-center gap-2 cursor-pointer group">
                                                                <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-full bg-white/10 flex items-center justify-center overflow-hidden shrink-0 shadow-md group-hover:scale-105 transition-transform">
                                                                    {actor.profileUrl ? (
                                                                        <img src={actor.profileUrl} alt={actor.name} className="w-full h-full object-cover" />
                                                                    ) : (
                                                                        <span className="text-white/50 text-2xl font-bold uppercase">{actor.name.charAt(0)}</span>
                                                                    )}
                                                                </div>
                                                                <span className="text-white font-medium text-sm text-center line-clamp-2 group-hover:text-red-500 transition-colors">{actor.name}</span>
                                                            </div>
                                                        ))
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* View All button */}
                                    <div className="flex justify-center mt-8 pt-6 border-t border-white/[0.08]">
                                        <button
                                            onClick={handleViewAll}
                                            className="group relative w-full max-w-4xl px-8 py-4 flex items-center justify-center gap-3 rounded-lg transition-all duration-300 bg-transparent hover:bg-white border-2 border-white/20 hover:border-white cursor-pointer select-none"
                                        >
                                            <Search className="w-5 h-5 text-zinc-400 group-hover:text-black transition-colors" />
                                            <span className="text-white/80 group-hover:text-black text-base font-bold tracking-wider uppercase transition-colors">
                                                Xem toàn bộ kết quả
                                            </span>
                                            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-white/5 group-hover:bg-black/10 transition-all duration-300 group-hover:translate-x-1">
                                                <ChevronDown className="w-4 h-4 text-zinc-400 group-hover:text-black rotate-[-90deg] transition-colors" />
                                            </div>
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <div className="text-center py-12">
                                    <Search className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                                    <p className="text-gray-400">Không tìm thấy kết quả cho &quot;{searchQuery}&quot;</p>
                                    <p className="text-gray-600 text-sm mt-2">Thử tìm kiếm với từ khóa khác</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Search tips when empty */}
                    {!searchQuery.trim() && (
                        <div className="mt-8 text-center">
                            <p className="text-gray-500 text-sm">Gợi ý: Tìm kiếm theo tên phim tiếng Việt hoặc tiếng Anh</p>
                            <div className="flex flex-wrap justify-center gap-2 mt-4">
                                {['Hành động', 'Tình cảm', 'Kinh dị', 'Hoạt hình'].map((tag) => (
                                    <button
                                        key={tag}
                                        onClick={() => setSearchQuery(tag)}
                                        className="px-3 py-1.5 bg-gray-800 text-gray-400 text-sm rounded-full hover:bg-gray-700 hover:text-white transition-colors"
                                    >
                                        {tag}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
