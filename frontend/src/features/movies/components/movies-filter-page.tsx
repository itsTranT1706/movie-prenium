'use client';

import { useState, useEffect, useCallback } from 'react';
import { SlidersHorizontal, PanelLeftClose, PanelLeft, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { FilterBar } from './filter-bar';
import { FilterState } from '@/shared/constants/filter-options';
import { MobileFilterDrawer } from './mobile-filter-drawer';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { StageSpotlight, MovieCard } from '@/shared/components/ui';
import { SimplePagination } from './simple-pagination';
import { apiClient } from '@/shared/lib/api';
import { Movie } from '@/types';
import { FILTER_DEFAULTS, hasActiveFilters, countActiveFilters } from '@/shared/constants/filter-options';

export interface MoviesFilterPageProps {
    initialMovies?: Movie[];
    initialPage?: number;
    initialTotalPages?: number;
    pageTitle?: string;
    baseUrl?: string;
    initialSearchQuery?: string;
    initialFilters?: Partial<FilterState> & { type?: string };
    apiEndpoint?: string;
    showTrendingBadge?: boolean;
    enablePagination?: boolean;
    spotlightColor?: 'purple' | 'blue' | 'red' | 'gold' | 'green' | 'silver' | 'pink' | 'orange' | 'cyan' | 'emerald';
}

export function MoviesFilterPage({
    initialMovies = [],
    initialPage = 1,
    initialTotalPages = 1,
    pageTitle = 'Phim Phổ Biến',
    baseUrl = '/movies',
    initialSearchQuery = '',
    initialFilters = {},
    apiEndpoint,
    showTrendingBadge = false,
    enablePagination = true,
    spotlightColor = 'blue',
}: MoviesFilterPageProps) {
    const isMobile = useMediaQuery('(max-width: 768px)');
    const [filters, setFilters] = useState<FilterState>({
        search: initialSearchQuery,
        genres: [],
        countries: [],
        yearRange: [FILTER_DEFAULTS.YEAR_FROM, FILTER_DEFAULTS.YEAR_TO],
        languages: [],
        ...initialFilters,
    });
    const [movieType] = useState<string | undefined>(initialFilters.type);
    const [movies, setMovies] = useState<Movie[]>(initialMovies);
    const [currentPage, setCurrentPage] = useState(initialPage);
    const [totalPages, setTotalPages] = useState(initialTotalPages);
    const [isLoading, setIsLoading] = useState(false);
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
    const [isUsingFilterApi, setIsUsingFilterApi] = useState(false);

    // Sync search when URL search query changes (e.g. from Header search)
    useEffect(() => {
        if (initialSearchQuery !== filters.search) {
            const newFilters = { ...filters, search: initialSearchQuery };
            setFilters(newFilters);
            // URL changes (from top search bar) should trigger immediately
            fetchFilteredMovies(1, newFilters);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialSearchQuery]);

    // Initial load fetch if results are empty
    useEffect(() => {
        const hasUrlFilters = Object.keys(initialFilters).length > 0 || initialSearchQuery;
        if (movies.length === 0) {
            if (hasUrlFilters) {
                fetchFilteredMovies(1);
            } else if (apiEndpoint) {
                fetchOriginalMovies(1);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Initialize pagination for apiEndpoint mode
    useEffect(() => {
        if (apiEndpoint && initialMovies.length > 0) {
            setTotalPages(initialMovies.length >= 20 ? 2 : 1);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Check if user has applied additional filters beyond initial
    const hasAdditionalFilters = hasActiveFilters(filters);
    const activeFilterCount = countActiveFilters(filters);

    // Fetch filtered movies (filter API)
    const fetchFilteredMovies = useCallback(async (page: number = 1, currentFilters: FilterState = filters) => {
        setIsLoading(true);
        setIsUsingFilterApi(true);
        try {
            const response = await apiClient.filterMovies({
                search: currentFilters.search || undefined,
                genres: currentFilters.genres.length > 0 ? currentFilters.genres : undefined,
                countries: currentFilters.countries.length > 0 ? currentFilters.countries : undefined,
                yearFrom: currentFilters.yearRange[0] !== FILTER_DEFAULTS.YEAR_FROM ? currentFilters.yearRange[0] : undefined,
                yearTo: currentFilters.yearRange[1] !== FILTER_DEFAULTS.YEAR_TO ? currentFilters.yearRange[1] : undefined,
                year: currentFilters.year,
                languages: currentFilters.languages.length > 0 ? currentFilters.languages : undefined,
                type: currentFilters.type || movieType,
                sort: currentFilters.sort,
                rating: currentFilters.rating,
                page,
                limit: isMobile ? 6 : FILTER_DEFAULTS.PAGE_LIMIT,
            });

            if (response.success && response.data) {
                setMovies(response.data);
                setCurrentPage(page);
                if (response.pagination?.totalPages) {
                    setTotalPages(response.pagination.totalPages);
                } else if (response.data.length >= (isMobile ? 6 : FILTER_DEFAULTS.PAGE_LIMIT)) {
                    setTotalPages(page + 1);
                } else if (response.data.length > 0) {
                    setTotalPages(page);
                } else {
                    setTotalPages(1);
                }
            }
        } catch (error) {
            console.error('Failed to fetch filtered movies:', error);
        } finally {
            setIsLoading(false);
        }
    }, [filters, movieType, isMobile]);

    const handleFilterChange = (newFilters: FilterState) => {
        setFilters(newFilters);
        fetchFilteredMovies(1, newFilters);
    };

    // Fetch via original API endpoint (for popular/trending pages)
    const fetchOriginalMovies = useCallback(async (page: number = 1) => {
        if (!apiEndpoint) return;
        setIsLoading(true);
        setIsUsingFilterApi(false);
        const limit = isMobile ? 6 : 18;
        try {
            const response = await apiClient.get(`${apiEndpoint}?page=${page}&limit=${limit}`);
            if (response.success && response.data) {
                setMovies(response.data as Movie[]);
                setCurrentPage(page);
                if (response.pagination?.totalPages) {
                    setTotalPages(response.pagination.totalPages);
                } else {
                    setTotalPages((response.data as Movie[]).length >= limit ? page + 1 : page);
                }
            }
        } catch (error) {
            console.error('Failed to fetch movies:', error);
        } finally {
            setIsLoading(false);
        }
    }, [apiEndpoint, isMobile]);

    // Simple effect to handle initial movies reset
    useEffect(() => {
        if (!hasAdditionalFilters && !initialFilters.type && apiEndpoint) {
            setMovies(initialMovies);
            setCurrentPage(1);
            setIsUsingFilterApi(false);
            setTotalPages(initialMovies.length >= (isMobile ? 6 : 18) ? 2 : 1);
        }
    }, [filters, hasAdditionalFilters, initialFilters.type, apiEndpoint, initialMovies, isMobile]);

    // Handle page navigation
    const handlePageChange = (page: number) => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (isUsingFilterApi || Object.keys(initialFilters).length > 0) {
            fetchFilteredMovies(page);
        } else if (apiEndpoint) {
            fetchOriginalMovies(page);
        } else {
            fetchFilteredMovies(page);
        }
    };

    return (
        <div className="min-h-screen bg-[#0a0a0a] pt-16 lg:pt-20 relative overflow-hidden">
            <StageSpotlight color={spotlightColor} intensity="high" />

            {/* Mobile Filter Drawer */}
            <MobileFilterDrawer
                isOpen={isMobileFilterOpen}
                onClose={() => setIsMobileFilterOpen(false)}
                filters={filters}
                onFilterChange={handleFilterChange}
            />

            {/* Main Layout */}
            <div className="px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[2000px] mx-auto relative z-10">
                {/* Header Section */}
                <div className="mb-8 space-y-6">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                        <div className="flex items-start justify-between w-full md:w-auto">
                            <div>
                                <h1 className="text-3xl lg:text-4xl font-black text-white mb-2 uppercase tracking-tighter italic">
                                    {pageTitle}
                                </h1>
                                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                                    {isLoading ? (
                                        <span>Đang tải...</span>
                                    ) : (
                                        <>
                                            <span className="text-white">{movies.length}</span>
                                            <span>Kết quả</span>
                                            {enablePagination && totalPages > 1 && (
                                                <>
                                                    <span className="text-zinc-800">•</span>
                                                    <span>Trang {currentPage}/{totalPages}</span>
                                                </>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* New Mobile Filter Button - Visible right next to title on mobile */}
                            <button
                                onClick={() => setIsMobileFilterOpen(true)}
                                className="lg:hidden flex items-center gap-2 bg-white text-black px-4 py-2.5 rounded-xl font-black shadow-[0_10px_30px_rgba(255,255,255,0.1)] active:scale-95 transition-all text-[10px] uppercase tracking-widest border border-white/20"
                            >
                                <SlidersHorizontal className="w-3.5 h-3.5" />
                                <span>Lọc</span>
                                {activeFilterCount > 0 && (
                                    <span className="bg-black text-white w-4 h-4 flex items-center justify-center rounded-full text-[8px] ml-0.5">
                                        {activeFilterCount}
                                    </span>
                                )}
                            </button>
                        </div>

                        {/* Status Badges */}
                        <div className="flex flex-wrap gap-2">
                            {isUsingFilterApi && (
                                <span className="px-3 py-1 rounded-lg bg-zinc-900 text-[10px] text-zinc-400 border border-white/5 font-black uppercase tracking-wider">
                                    Đã lọc
                                </span>
                            )}
                            {activeFilterCount > 0 && (
                                <span className="px-3 py-1 rounded-lg bg-white/10 text-[10px] text-white border border-white/10 font-black uppercase tracking-wider">
                                    {activeFilterCount} Tiêu chí
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Desktop Filter Bar */}
                    {!isMobile && (
                        <div className="hidden lg:block">
                            <FilterBar
                                filters={filters}
                                onFilterChange={handleFilterChange}
                            />
                        </div>
                    )}
                </div>

                {/* Loading State Overlay */}
                {isLoading && (
                    <div className="flex items-center justify-center py-40">
                        <div className="relative">
                            <div className="w-16 h-16 rounded-full border-2 border-white/10 border-t-white animate-spin"></div>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-8 h-8 rounded-full bg-white/5 animate-pulse"></div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Movies Grid */}
                <AnimatePresence mode="wait">
                    {!isLoading && movies.length > 0 && (
                        <motion.div
                            key="grid"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.3 }}
                        >
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-3 sm:gap-4 lg:gap-6">
                                {movies.map((movie, index) => (
                                    <MovieCard
                                        key={movie.id}
                                        movie={{
                                            ...movie,
                                            duration: movie.duration ? `${movie.duration} phút` : undefined,
                                        }}
                                        enablePreview={true}
                                        priority={index < 6}
                                    />
                                ))}
                            </div>

                            {enablePagination && totalPages > 1 && (
                                <SimplePagination
                                    currentPage={currentPage}
                                    totalPages={totalPages}
                                    onPageChange={handlePageChange}
                                    isLoading={isLoading}
                                />
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Empty State */}
                {!isLoading && movies.length === 0 && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex flex-col items-center justify-center py-32 text-center"
                    >
                        <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6">
                            <X className="w-10 h-10 text-gray-600" />
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-2">Không tìm thấy kết quả</h3>
                        <p className="text-gray-500 max-w-md">
                            Chúng tôi không tìm thấy phim nào khớp với bộ lọc của bạn. Thử thay đổi tiêu chí hoặc xóa bộ lọc để xem thêm kết quả.
                        </p>
                        <button
                            onClick={() => handleFilterChange({
                                search: '',
                                genres: [],
                                countries: [],
                                yearRange: [FILTER_DEFAULTS.YEAR_FROM, FILTER_DEFAULTS.YEAR_TO],
                                languages: [],
                            })}
                            className="mt-8 px-8 py-3 rounded-xl bg-white text-black font-bold hover:bg-gray-200 transition-all active:scale-95"
                        >
                            Xóa tất cả bộ lọc
                        </button>
                    </motion.div>
                )}
            </div>
        </div>
    );
}
