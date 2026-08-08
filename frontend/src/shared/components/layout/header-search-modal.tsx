'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ChevronDown, X, Loader2, Brain, Type, History, TrendingUp, TrendingDown, Trash2 } from 'lucide-react';
import { apiClient } from '@/shared/lib/api';
import MovieCard from '@/shared/components/ui/movie-card';
import { getWatchUrlId } from '@/shared/lib/utils/movie-url';
import { useQuery } from '@tanstack/react-query';
import { useLoading } from '@/shared/contexts';
import { useAuth } from '@/features/auth/hooks/use-auth';
import {
    useSearchHistory,
    useSearchSuggestions,
    useSaveSearchHistory,
    useDeleteSearchHistory,
    useClearAllSearchHistory
} from '@/shared/hooks/useSearchHistory';

interface HeaderSearchModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function HeaderSearchModal({ isOpen, onClose }: HeaderSearchModalProps) {
    const router = useRouter();
    const { showLoading } = useLoading();
    const { user } = useAuth();

    const [searchMode, setSearchMode] = useState<'normal' | 'smart'>('normal');
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
    const [submittedQuery, setSubmittedQuery] = useState('');
    const [isFocused, setIsFocused] = useState(false);
    
    const searchInputRef = useRef<HTMLInputElement>(null);
    const searchContainerRef = useRef<HTMLDivElement>(null);
    const popoverRef = useRef<HTMLDivElement>(null);

    const { data: searchHistory = [] } = useSearchHistory(!!user && isOpen);
    const { data: searchSuggestions = [] } = useSearchSuggestions(debouncedSearchQuery, !!user && isOpen && !!debouncedSearchQuery);
    
    const { mutate: saveSearchHistory } = useSaveSearchHistory();
    const { mutate: deleteSearchHistory } = useDeleteSearchHistory();
    const { mutate: clearAllHistory } = useClearAllSearchHistory();

    const FALLBACK_POPULAR_SEARCHES = useMemo(
        () => ['doraemon', 'conan', 'tiếng yêu này anh dịch được không'],
        []
    );

    const { data: popularKeywords = [] } = useSearchSuggestions('', isOpen && searchMode === 'normal');

    const displayPopularSearches = useMemo(() => {
        if (popularKeywords && popularKeywords.length > 0) {
            return popularKeywords;
        }
        return FALLBACK_POPULAR_SEARCHES;
    }, [popularKeywords, FALLBACK_POPULAR_SEARCHES]);

    const handleSearch = useCallback(() => {
        if (searchQuery.trim()) {
            setSubmittedQuery(searchQuery);
        }
    }, [searchQuery]);

    // Debounce search query input (normal mode only)
    useEffect(() => {
        if (searchMode !== 'normal') return;
        if (!searchQuery.trim()) {
            setDebouncedSearchQuery('');
            return;
        }
        const id = setTimeout(() => setDebouncedSearchQuery(searchQuery), 500);
        return () => clearTimeout(id);
    }, [searchQuery, searchMode]);

    // Reset search state when modal closes
    useEffect(() => {
        if (!isOpen) {
            setSearchQuery('');
            setDebouncedSearchQuery('');
            setSubmittedQuery('');
            setSearchMode('normal');
        }
    }, [isOpen]);

    // Close popover when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                searchInputRef.current && 
                !searchInputRef.current.contains(event.target as Node) &&
                popoverRef.current && 
                !popoverRef.current.contains(event.target as Node)
            ) {
                setIsFocused(false);
            }
        };

        if (isFocused) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isFocused]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            if (searchMode === 'smart') {
                if (searchQuery.trim()) {
                    saveSearchHistory({ query: searchQuery.trim(), mode: 'smart' });
                    handleSearch();
                }
            } else if (searchQuery.trim()) {
                saveSearchHistory({ query: searchQuery.trim(), mode: 'normal' });
                showLoading('skeleton');
                router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
                onClose();
            }
            setIsFocused(false);
        }
    }, [searchMode, searchQuery, handleSearch, router, onClose, showLoading, saveSearchHistory]);

    // Reset submittedQuery when mode changes
    useEffect(() => {
        setSubmittedQuery('');
    }, [searchMode]);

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
        enabled: !!debouncedSearchQuery.trim() && isOpen && searchMode === 'normal',
        staleTime: 5 * 60 * 1000,
    });


    const { data: semanticResponse, isLoading: isSearchingSemantic } = useQuery({
        queryKey: ['movies', 'search-semantic', submittedQuery],
        queryFn: () => apiClient.searchSemantic(submittedQuery, 12),
        enabled: !!submittedQuery.trim() && isOpen && searchMode === 'smart',
        staleTime: 5 * 60 * 1000,
    });

    const isSearching = isSearchingMovies || isSearchingSemantic;

    const searchResults = useMemo(() => ({
        movies: moviesResponse?.success && moviesResponse.data?.items ? moviesResponse.data.items.slice(0, 4) : [],
        semantic: (semanticResponse as any)?.success && (semanticResponse as any).data?.items ? (semanticResponse as any).data.items : [],
        totals: {
            movies: moviesResponse?.success && typeof moviesResponse.data?.total === 'number' ? moviesResponse.data.total : 0,
            semantic: (semanticResponse as any)?.success && typeof (semanticResponse as any).data?.total === 'number' ? (semanticResponse as any).data.total : 0,
        },
    }), [moviesResponse, semanticResponse]);

    const hasResults = useMemo(() =>
        searchMode === 'smart'
            ? searchResults.semantic.length > 0
            : searchResults.movies.length > 0,
        [searchResults, searchMode]);

    const handleViewAll = useCallback(() => {
        if (searchQuery.trim()) saveSearchHistory({ query: searchQuery.trim(), mode: searchMode });
        showLoading('skeleton');
        router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
        onClose();
    }, [searchQuery, router, onClose, showLoading, saveSearchHistory, searchMode]);

    const handleMovieClick = useCallback((movie: any) => {
        if (searchQuery.trim()) saveSearchHistory({ query: searchQuery.trim(), mode: searchMode });
        onClose();
        showLoading('fade');
        const identifier = getWatchUrlId(movie) || movie.slug;
        router.push(`/movies/${identifier}`);
    }, [searchQuery, router, onClose, showLoading, saveSearchHistory]);

    const handleSuggestionClick = useCallback((query: string) => {
        saveSearchHistory({ query, mode: searchMode });
        setSearchQuery(query);
        showLoading('skeleton');
        router.push(`/search?q=${encodeURIComponent(query)}`);
        onClose();
    }, [router, onClose, showLoading, saveSearchHistory, searchMode]);

    if (!isOpen) return null;

    return (
        <div
            ref={searchContainerRef}
            className="fixed inset-0 z-[60] bg-[#141414]/95 backdrop-blur-md overflow-y-auto"
        >

            <div className="w-full h-full py-6 flex flex-col">
                <button onClick={onClose} className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white z-10">
                    <X className="w-6 h-6" />
                </button>

                {/* Search input */}
                <div className="w-full max-w-4xl mx-auto pt-12 px-4">
                    <div className="relative flex items-center group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-400 group-focus-within:text-white transition-colors z-10" />
                        <input
                            ref={searchInputRef}
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={handleKeyDown}
                            onFocus={() => setIsFocused(true)}
                            placeholder={searchMode === 'smart' ? 'Mô tả nội dung phim bạn muốn xem...' : 'Tìm kiếm phim, diễn viên, nhà sản xuất...'}
                            className="w-full pl-14 pr-28 py-4 bg-[#333]/80 border border-[#333] focus:bg-[#141414] focus:border-white/50 rounded text-white text-xl placeholder-gray-500 focus:outline-none transition-all shadow-lg"
                        />
                        {searchMode === 'smart' && (
                            <button
                                onClick={handleSearch}
                                disabled={!searchQuery.trim() || isSearchingSemantic}
                                className="absolute right-2 top-1/2 -translate-y-1/2 px-6 py-2 bg-[#E50914] text-white text-sm font-medium rounded hover:bg-[#b20710] disabled:opacity-50 disabled:hover:bg-[#E50914] transition-all flex items-center justify-center min-w-[80px]"
                            >
                                {isSearchingSemantic ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    'Tìm kiếm'
                                )}
                            </button>
                        )}
                        {searchMode === 'normal' && isSearching && (
                            <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 animate-spin" />
                        )}

                        {/* History & Suggestions Popover */}
                        {isFocused && !!user && searchMode === 'normal' && (
                            <div 
                                ref={popoverRef}
                                className="absolute top-full left-0 right-0 mt-2 bg-[#141414] border border-[#333] rounded-md shadow-xl overflow-hidden z-50 max-h-[350px] overflow-y-auto"
                            >
                                {!debouncedSearchQuery ? (
                                    searchHistory.length > 0 ? (
                                        <div className="py-2">
                                            <div className="px-4 py-2 flex items-center justify-between text-xs font-semibold text-gray-400 uppercase tracking-wider">
                                                <span>Lịch sử tìm kiếm</span>
                                                <button 
                                                    onClick={() => clearAllHistory()}
                                                    className="hover:text-white transition-colors"
                                                >
                                                    Xóa tất cả
                                                </button>
                                            </div>
                                            {searchHistory.map((item: any) => (
                                                <div key={item.id} className="flex items-center justify-between group/item px-4 py-3 hover:bg-[#222] transition-colors cursor-pointer">
                                                    <div 
                                                        className="flex items-center gap-3 flex-1"
                                                        onClick={() => handleSuggestionClick(item.query)}
                                                    >
                                                        <History className="w-4 h-4 text-gray-500" />
                                                        <span className="text-gray-200 text-base">{item.query}</span>
                                                    </div>
                                                    <button 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            deleteSearchHistory(item.id);
                                                        }}
                                                        className="opacity-0 group-hover/item:opacity-100 p-2 hover:text-white text-gray-500 transition-all"
                                                        title="Xóa"
                                                    >
                                                        <X className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="px-4 py-8 text-center text-gray-500 text-sm">
                                            Chưa có lịch sử tìm kiếm
                                        </div>
                                    )
                                ) : (
                                    searchSuggestions.length > 0 && (
                                        <div className="py-2">
                                            <div className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                                                Gợi ý tìm kiếm
                                            </div>
                                            {searchSuggestions.map((suggestion: string, idx: number) => (
                                                <div 
                                                    key={idx} 
                                                    className="flex items-center gap-3 px-4 py-3 hover:bg-[#222] transition-colors cursor-pointer"
                                                    onClick={() => handleSuggestionClick(suggestion)}
                                                >
                                                    <TrendingUp className="w-4 h-4 text-gray-500" />
                                                    <span className="text-gray-200 text-base">{suggestion}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )
                                )}
                            </div>
                        )}
                    </div>
                    <div className="flex items-center justify-center gap-2 mt-4">
                        <button
                            onClick={() => setSearchMode('normal')}
                            className={`flex items-center gap-1.5 px-4 py-2 rounded text-sm font-medium transition-all ${
                                searchMode === 'normal'
                                    ? 'bg-white text-black shadow-sm'
                                    : 'bg-[#333] text-gray-400 hover:text-white hover:bg-[#444]'
                            }`}
                        >
                            <Type className="w-3.5 h-3.5" />
                            Tìm thường
                        </button>
                        <button
                            onClick={() => setSearchMode('smart')}
                            className={`flex items-center gap-1.5 px-4 py-2 rounded text-sm font-medium transition-all ${
                                searchMode === 'smart'
                                    ? 'bg-[#E50914] text-white shadow-sm shadow-red-900/50'
                                    : 'bg-[#333] text-gray-400 hover:text-white hover:bg-[#444]'
                            }`}
                        >
                            <Brain className="w-3.5 h-3.5" />
                            Smart Search
                        </button>
                    </div>
                </div>

                {/* Results */}
                <div className="max-w-4xl mx-auto pt-8 px-4 sm:px-6 lg:px-8 w-full">
                    {searchQuery.trim() && (
                        <div className="mt-6">
                            {isSearching ? (
                                <div className="flex items-center justify-center py-12">
                                    <Loader2 className="w-8 h-8 text-white animate-spin" />
                                    <span className="ml-3 text-gray-400">Đang tìm kiếm...</span>
                                </div>
                            ) : hasResults ? (
                                <>
                                    {/* Normal Search Results */}
                                    {searchMode === 'normal' && (searchResults.movies.length > 0 || isSearchingMovies) && (
                                        <div>
                                            <h3 className="text-white/80 font-bold uppercase tracking-wider mb-4 text-sm flex items-center gap-2">
                                                <div className="w-1 h-4 bg-red-600 rounded-full" />
                                                Phim
                                                {!isSearchingMovies && (
                                                    <span className="text-white/50 font-normal text-xs ml-1">({searchResults.movies.length}/{searchResults.totals.movies})</span>
                                                )}
                                            </h3>
                                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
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
                                                                movie={movie}
                                                                enablePreview={false}
                                                                priority={index < 4}
                                                            />
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* Smart Search Results */}
                                    {searchMode === 'smart' && searchResults.semantic.length > 0 && (
                                        <div>
                                            <h3 className="text-white/80 font-bold uppercase tracking-wider mb-4 text-sm flex items-center gap-2">
                                                <div className="w-1 h-4 bg-[#E50914] rounded-full" />
                                                Kết quả thông minh
                                                <span className="text-white/50 font-normal text-xs ml-1">({searchResults.semantic.length})</span>
                                            </h3>
                                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 sm:gap-6">
                                                {searchResults.semantic.map((movie: any, index: number) => (
                                                    <div
                                                        key={movie.id || movie.slug}
                                                        onClick={() => handleMovieClick(movie)}
                                                        className="w-full cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-transform duration-200"
                                                    >
                                                        <MovieCard movie={movie} enablePreview={false} priority={index < 6} />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* View All button */}
                                    {searchMode === 'normal' && (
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
                                    )}
                                </>
                            ) : (
                                <div className="text-center py-12">
                                    {searchMode === 'smart' ? (
                                        <Brain className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                                    ) : (
                                        <Search className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                                    )}
                                    <p className="text-gray-400">Không tìm thấy kết quả cho &quot;{searchQuery}&quot;</p>
                                    <p className="text-gray-600 text-sm mt-2">
                                        {searchMode === 'smart'
                                            ? 'Thử mô tả chi tiết hơn về nội dung phim bạn muốn xem'
                                            : 'Thử tìm kiếm với từ khóa khác'}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Search tips when empty */}
                    {!searchQuery.trim() && (
                        <div className="mt-8 text-center">
                            {searchMode === 'smart' ? (
                                <>
                                    <p className="text-gray-500 text-sm">Mô tả nội dung phim bạn muốn xem, tôi sẽ tìm giúp bạn</p>
                                    <div className="flex flex-wrap justify-center gap-2 mt-4">
                                        {['Phim hài lãng mạn Trung Quốc', 'Cô gái lừa đảo giả làm bạn gái', 'Siêu anh hùng hành động', 'Kinh dị ma quỷ ám ảnh'].map((tag) => (
                                            <button
                                                key={tag}
                                                onClick={() => setSearchQuery(tag)}
                                                className="px-4 py-2 bg-transparent border border-gray-600 text-gray-300 text-sm rounded hover:bg-gray-800 hover:border-gray-400 hover:text-white transition-colors"
                                            >
                                                {tag}
                                            </button>
                                        ))}
                                    </div>
                                </>
                            ) : (
                                <>
                                    <p className="text-gray-500 text-sm">Từ khóa tìm kiếm phổ biến</p>
                                    <div className="flex flex-wrap justify-center gap-2 mt-4">
                                        {displayPopularSearches.map((tag: string, index: number) => {
                                            const isTop4 = index < 4;
                                            // Deterministic: even index = trending up, odd = trending down
                                            const isTrendingUp = isTop4 && index % 2 === 0;
                                            const isTrendingDown = isTop4 && index % 2 !== 0;
                                            return (
                                                <button
                                                    key={tag}
                                                    onClick={() => handleSuggestionClick(tag)}
                                                    className="group flex items-center gap-1.5 px-4 py-2 bg-transparent border border-gray-600 text-gray-300 text-sm rounded hover:bg-gray-800 hover:border-gray-400 hover:text-white transition-colors"
                                                >
                                                    {isTrendingUp && (
                                                        <TrendingUp className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                                                    )}
                                                    {isTrendingDown && (
                                                        <TrendingDown className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
                                                    )}
                                                    {tag}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
