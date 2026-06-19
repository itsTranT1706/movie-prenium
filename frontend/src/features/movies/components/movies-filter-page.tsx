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
import { useQuery } from '@tanstack/react-query';

export interface MoviesFilterPageProps {
    initialMovies?: Movie[];
    initialPage?: number;
    initialTotalPages?: number;
    initialTotal?: number;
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
    initialTotal = 0,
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
    const [currentPage, setCurrentPage] = useState(initialPage);
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

    // Sync search when URL search query changes (e.g. from Header search)
    useEffect(() => {
        if (initialSearchQuery !== filters.search) {
            setFilters(prev => ({ ...prev, search: initialSearchQuery }));
            setCurrentPage(1);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialSearchQuery]);

    // Check if user has applied additional filters beyond initial
    const hasAdditionalFilters = hasActiveFilters(filters);
    const activeFilterCount = countActiveFilters(filters);
    const hasActiveFiltersOrSearch = hasAdditionalFilters || !!filters.search || !!filters.type;

    // React Query to fetch movies based on filters and pagination
    const { data: queryData, isLoading: isQueryLoading } = useQuery({
        queryKey: ['movies-filter', { apiEndpoint, filters, currentPage, isMobile, movieType }],
        queryFn: async () => {
            if (hasActiveFiltersOrSearch) {
                const response = await apiClient.filterMovies({
                    search: filters.search || undefined,
                    genres: filters.genres.length > 0 ? filters.genres : undefined,
                    countries: filters.countries.length > 0 ? filters.countries : undefined,
                    yearFrom: filters.yearRange[0] !== FILTER_DEFAULTS.YEAR_FROM ? filters.yearRange[0] : undefined,
                    yearTo: filters.yearRange[1] !== FILTER_DEFAULTS.YEAR_TO ? filters.yearRange[1] : undefined,
                    year: filters.year,
                    languages: filters.languages.length > 0 ? filters.languages : undefined,
                    type: filters.type || movieType,
                    sort: filters.sort,
                    rating: filters.rating,
                    page: currentPage,
                    limit: isMobile ? 9 : FILTER_DEFAULTS.PAGE_LIMIT,
                });

                if (response.success && response.data) {
                    let calcTotalPages = 1;
                    const limit = isMobile ? 9 : FILTER_DEFAULTS.PAGE_LIMIT;
                    if (response.pagination?.totalPages) {
                        calcTotalPages = response.pagination.totalPages;
                    } else if (response.data.length >= limit) {
                        calcTotalPages = currentPage + 1;
                    } else if (response.data.length > 0) {
                        calcTotalPages = currentPage;
                    }

                    return {
                        movies: response.data,
                        totalPages: calcTotalPages,
                        totalResults: response.pagination?.total !== undefined ? response.pagination.total : response.data.length,
                        isUsingFilterApi: true,
                    };
                }
            } else if (apiEndpoint) {
                const limit = isMobile ? 9 : 18;
                const response = await apiClient.get(`${apiEndpoint}?page=${currentPage}&limit=${limit}`);
                if (response.success && response.data) {
                    const moviesList = response.data as Movie[];
                    let calcTotalPages = 1;
                    if (response.pagination?.totalPages) {
                        calcTotalPages = response.pagination.totalPages;
                    } else {
                        calcTotalPages = moviesList.length >= limit ? currentPage + 1 : currentPage;
                    }

                    return {
                        movies: moviesList,
                        totalPages: calcTotalPages,
                        totalResults: response.pagination?.total !== undefined ? response.pagination.total : moviesList.length,
                        isUsingFilterApi: false,
                    };
                }
            }

            // Fallback
            return {
                movies: initialMovies,
                totalPages: initialTotalPages > 1 ? initialTotalPages : (initialMovies.length >= (isMobile ? 9 : 18) ? 2 : 1),
                totalResults: initialTotal || initialMovies.length,
                isUsingFilterApi: false,
            };
        },
        initialData: () => {
            const isInitialState = currentPage === initialPage && !hasActiveFiltersOrSearch;
            if (isInitialState && initialMovies.length > 0) {
                return {
                    movies: initialMovies,
                    totalPages: initialTotalPages > 1 ? initialTotalPages : (initialMovies.length >= (isMobile ? 9 : 18) ? 2 : 1),
                    totalResults: initialTotal || initialMovies.length,
                    isUsingFilterApi: false,
                };
            }
            return undefined;
        },
        placeholderData: (previousData) => previousData,
        staleTime: 5000,
    });

    const movies = queryData?.movies || [];
    const totalPages = queryData?.totalPages || 1;
    const totalResults = queryData?.totalResults || 0;
    const isUsingFilterApi = queryData?.isUsingFilterApi || false;
    const isLoading = isQueryLoading;

    const handleFilterChange = (newFilters: FilterState) => {
        setFilters(newFilters);
        setCurrentPage(1);
    };

    const handlePageChange = (page: number) => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setCurrentPage(page);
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
                                <h1 className="text-2xl lg:text-3xl font-bold text-white mb-2 uppercase tracking-wider border-l-4 border-[#ff2020] pl-4 shadow-black drop-shadow-lg">
                                    {pageTitle}
                                </h1>
                                <div className="flex items-center gap-2 text-xs text-zinc-400">
                                    {isLoading ? (
                                        <span>Đang tải...</span>
                                    ) : (
                                        <>
                                            <span className="text-white font-medium">{totalResults}</span>
                                            <span>kết quả</span>
                                            {enablePagination && totalPages > 1 && (
                                                <>
                                                    <span className="text-zinc-800">•</span>
                                                    <span>trang {currentPage}/{totalPages}</span>
                                                </>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* New Mobile Filter Button - Visible right next to title on mobile */}
                            <button
                                onClick={() => setIsMobileFilterOpen(true)}
                                className="lg:hidden flex items-center gap-2 bg-white text-black px-4 py-2 rounded-md font-bold shadow-[0_10px_30px_rgba(255,255,255,0.1)] active:scale-95 transition-all text-xs border border-white/20"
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
                            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-2 sm:gap-4 lg:gap-6">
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
