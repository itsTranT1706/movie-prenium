'use client';

import { useState, useEffect, useCallback } from 'react';
import { SlidersHorizontal, PanelLeftClose, PanelLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { FilterSidebar } from './filter-sidebar';
import { FilterState } from '@/shared/constants/filter-options';
import { MobileFilterDrawer } from './mobile-filter-drawer';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { StageSpotlight, MovieCard } from '@/shared/components/ui';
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
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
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

    // Ctrl+B to toggle sidebar
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.ctrlKey && e.key === 'b') {
                e.preventDefault();
                setIsSidebarOpen(prev => !prev);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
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
                languages: currentFilters.languages.length > 0 ? currentFilters.languages : undefined,
                type: movieType,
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
            <StageSpotlight color="gold" intensity="medium" />

            {/* Filter Toggle Buttons */}
            <div className="fixed top-20 right-4 lg:right-8 z-30 flex gap-2">
                {/* Mobile Filter Button */}
                <button
                    onClick={() => setIsMobileFilterOpen(true)}
                    className="lg:hidden flex items-center gap-2 bg-[#141414] text-white px-4 py-2 rounded-xl border border-white/10 hover:bg-[#1a1a1a] transition-colors shadow-lg"
                >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span className="text-sm">Filters</span>
                    {activeFilterCount > 0 && (
                        <span className="bg-white text-black text-xs px-2 py-0.5 rounded-full font-medium">
                            {activeFilterCount}
                        </span>
                    )}
                </button>

                {/* Desktop Sidebar Toggle */}
                <button
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="hidden lg:flex items-center gap-2 bg-[#141414] text-white px-4 py-2 rounded-xl border border-white/10 hover:bg-[#1a1a1a] transition-colors group shadow-lg"
                    title="Toggle Sidebar (Ctrl+B)"
                >
                    {isSidebarOpen ? (
                        <>
                            <PanelLeftClose className="w-4 h-4" />
                            <span className="text-sm">Ẩn Bộ Lọc</span>
                        </>
                    ) : (
                        <>
                            <PanelLeft className="w-4 h-4" />
                            <span className="text-sm">Hiện Bộ Lọc</span>
                        </>
                    )}
                    <span className="text-xs text-gray-500 group-hover:text-gray-400 ml-1">Ctrl+B</span>
                </button>
            </div>

            {/* Mobile Filter Drawer */}
            <MobileFilterDrawer
                isOpen={isMobileFilterOpen}
                onClose={() => setIsMobileFilterOpen(false)}
                filters={filters}
                onFilterChange={handleFilterChange}
            />

            {/* Main Layout */}
            <div className="flex gap-6 lg:gap-8 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[2000px] mx-auto transition-all duration-300 relative z-10">
                {/* Left Sidebar - Desktop Only */}
                <div
                    className={`hidden lg:block flex-shrink-0 transition-all duration-300 ${isSidebarOpen ? 'w-64 opacity-100' : 'w-0 opacity-0 overflow-hidden'
                        }`}
                >
                    <div className="sticky top-24 border-r border-white/10 pr-6">
                        <FilterSidebar filters={filters} onFilterChange={handleFilterChange} />
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 min-w-0 transition-all duration-300">
                    {/* Header */}
                    <div className="mb-8 pb-6 border-b border-white/10">
                        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-3">{pageTitle}</h1>
                        <div className="flex items-center gap-2 text-sm text-gray-400">
                            {isLoading ? (
                                <span>Đang tải...</span>
                            ) : (
                                <>
                                    <span className="font-medium text-white">{movies.length}</span>
                                    <span>phim</span>
                                    {enablePagination && totalPages > 1 && (
                                        <>
                                            <span className="text-gray-600">•</span>
                                            <span>Trang {currentPage} / {totalPages}</span>
                                        </>
                                    )}
                                    {isUsingFilterApi && (
                                        <>
                                            <span className="text-gray-600">•</span>
                                            <span className="text-yellow-500">Đã lọc</span>
                                        </>
                                    )}
                                    {!isUsingFilterApi && showTrendingBadge && (
                                        <>
                                            <span className="text-gray-600">•</span>
                                            <span className="text-green-500">Trending tuần này</span>
                                        </>
                                    )}
                                    {activeFilterCount > 0 && (
                                        <>
                                            <span className="text-gray-600">•</span>
                                            <span className="text-yellow-500">{activeFilterCount} bộ lọc</span>
                                        </>
                                    )}
                                </>
                            )}
                        </div>
                    </div>

                    {/* Loading State */}
                    {isLoading && (
                        <div className="flex items-center justify-center py-20">
                            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-white"></div>
                        </div>
                    )}

                    {/* Movies Grid with animation */}
                    <AnimatePresence mode="wait">
                        {!isLoading && movies.length > 0 && (
                            <motion.div
                                key="grid"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.25 }}
                            >
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-4 lg:gap-5">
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
                                    <div className="mt-12 flex justify-center items-center gap-2">
                                        <button
                                            onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                                            disabled={currentPage === 1 || isLoading}
                                            className="px-4 py-2 bg-[#1a1a1a] text-white rounded-lg border border-white/10 disabled:opacity-50 hover:bg-[#2a2a2a] transition-colors"
                                        >
                                            Trang Trước
                                        </button>
                                        <span className="text-gray-500 mx-4">
                                            Trang {currentPage} / {totalPages}
                                        </span>
                                        <button
                                            onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                                            disabled={currentPage >= totalPages || isLoading}
                                            className="px-4 py-2 bg-[#1a1a1a] text-white rounded-lg border border-white/10 disabled:opacity-50 hover:bg-[#2a2a2a] transition-colors"
                                        >
                                            Trang Sau
                                        </button>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Empty State */}
                    {!isLoading && movies.length === 0 && (
                        <div className="flex flex-col items-center justify-center py-20">
                            <div className="text-center">
                                <p className="text-xl text-gray-400 mb-2">Không tìm thấy phim</p>
                                <p className="text-sm text-gray-500">Thử điều chỉnh bộ lọc của bạn</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
