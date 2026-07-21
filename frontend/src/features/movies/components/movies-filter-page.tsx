'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { SlidersHorizontal, PanelLeftClose, PanelLeft, X, Languages, Building2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { FilterBar } from './filter-bar';
import { FilterState } from '@/shared/constants/filter-options';
import { MobileFilterDrawer } from './mobile-filter-drawer';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { StageSpotlight, MovieCard, NavigationLink } from '@/shared/components/ui';
import { CinematicFallback } from '@/shared/components/ui/cinematic-fallback';
import { SimplePagination } from './simple-pagination';
import { apiClient } from '@/shared/lib/api';
import { Movie } from '@/types';
import { FILTER_DEFAULTS, hasActiveFilters, countActiveFilters, isUsingOnlyInitialFilters } from '@/shared/constants/filter-options';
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
    useRoutePagination?: boolean;
    hideSpotlight?: boolean;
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
    useRoutePagination = false,
    hideSpotlight = false,
}: MoviesFilterPageProps) {
    const isMobile = useMediaQuery('(max-width: 768px)');
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [filters, setFilters] = useState<FilterState>({
        search: initialSearchQuery || (searchParams ? searchParams.get('search') || '' : ''),
        genres: (searchParams ? searchParams.get('genres')?.split(',').filter(Boolean) : null) || initialFilters.genres || [],
        countries: (searchParams ? searchParams.get('countries')?.split(',').filter(Boolean) : null) || initialFilters.countries || [],
        yearRange: [
            searchParams ? (searchParams.get('yearFrom') ? Number(searchParams.get('yearFrom')) : (initialFilters.yearRange?.[0] || FILTER_DEFAULTS.YEAR_FROM)) : FILTER_DEFAULTS.YEAR_FROM,
            searchParams ? (searchParams.get('yearTo') ? Number(searchParams.get('yearTo')) : (initialFilters.yearRange?.[1] || FILTER_DEFAULTS.YEAR_TO)) : FILTER_DEFAULTS.YEAR_TO
        ],
        languages: (searchParams ? searchParams.get('languages')?.split(',').filter(Boolean) : null) || initialFilters.languages || [],
        sort: (searchParams ? searchParams.get('sort') || undefined : undefined) || initialFilters.sort,
        rating: (searchParams ? searchParams.get('rating') || undefined : undefined) || initialFilters.rating,
        type: (searchParams ? searchParams.get('type') || undefined : undefined) || initialFilters.type,
    });
    const [currentPage, setCurrentPage] = useState(() => {
        if (searchParams && searchParams.has('page')) {
            return Number(searchParams.get('page'));
        }
        return initialPage;
    });
    const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

    // Sync state with URL searchParams and initialPage
    useEffect(() => {
        if (!searchParams) return;
        
        let urlPage = initialPage;
        if (searchParams.has('page')) {
            urlPage = Number(searchParams.get('page'));
        }

        if (urlPage !== currentPage) {
            setCurrentPage(urlPage);
        }

        const urlSearch = searchParams.get('search') || '';
        const urlGenres = (searchParams.has('genres') ? searchParams.get('genres')?.split(',').filter(Boolean) : null) || initialFilters.genres || [];
        const urlCountries = (searchParams.has('countries') ? searchParams.get('countries')?.split(',').filter(Boolean) : null) || initialFilters.countries || [];
        const urlYearFrom = searchParams.has('yearFrom') ? Number(searchParams.get('yearFrom')) : (initialFilters.yearRange?.[0] || FILTER_DEFAULTS.YEAR_FROM);
        const urlYearTo = searchParams.has('yearTo') ? Number(searchParams.get('yearTo')) : (initialFilters.yearRange?.[1] || FILTER_DEFAULTS.YEAR_TO);
        const urlLanguages = (searchParams.has('languages') ? searchParams.get('languages')?.split(',').filter(Boolean) : null) || initialFilters.languages || [];
        const urlSort = (searchParams.has('sort') ? searchParams.get('sort') : undefined) || initialFilters.sort;
        const urlRating = (searchParams.has('rating') ? searchParams.get('rating') : undefined) || initialFilters.rating;
        const urlType = (searchParams.has('type') ? searchParams.get('type') : undefined) || initialFilters.type;

        const hasFilterDiff =
            filters.search !== urlSearch ||
            JSON.stringify(filters.genres) !== JSON.stringify(urlGenres) ||
            JSON.stringify(filters.countries) !== JSON.stringify(urlCountries) ||
            filters.yearRange[0] !== urlYearFrom ||
            filters.yearRange[1] !== urlYearTo ||
            JSON.stringify(filters.languages) !== JSON.stringify(urlLanguages) ||
            filters.sort !== urlSort ||
            filters.rating !== urlRating ||
            filters.type !== urlType;

        if (hasFilterDiff) {
            setFilters({
                search: urlSearch,
                genres: urlGenres,
                countries: urlCountries,
                yearRange: [urlYearFrom, urlYearTo],
                languages: urlLanguages,
                sort: urlSort,
                rating: urlRating,
                type: urlType,
            });
        }
    }, [searchParams]);

    // Unified Search Tabs state
    const [searchTab, setSearchTab] = useState<'movies' | 'actors' | 'companies'>('movies');
    const [actorPage, setActorPage] = useState(1);
    const [companyPage, setCompanyPage] = useState(1);

    // Fetch Actors matching query with pagination
    const { data: actorsData, isLoading: isLoadingActors } = useQuery({
        queryKey: ['search-actors-page', filters.search, actorPage],
        queryFn: () => apiClient.searchActors(filters.search || '', actorPage, 24),
        enabled: baseUrl === '/search' && searchTab === 'actors' && !!filters.search,
        staleTime: 5 * 60 * 1000,
    });

    // Fetch Production Companies matching query with pagination
    const { data: companiesData, isLoading: isLoadingCompanies } = useQuery({
        queryKey: ['search-companies-page', filters.search, companyPage],
        queryFn: () => apiClient.searchCompanies(filters.search || '', companyPage, 24),
        enabled: baseUrl === '/search' && searchTab === 'companies' && !!filters.search,
        staleTime: 5 * 60 * 1000,
    });

    const actors = actorsData?.success && actorsData.data?.items ? actorsData.data.items : [];
    const totalActors = actorsData?.success && typeof actorsData.data?.total === 'number' ? actorsData.data.total : 0;
    const actorTotalPages = Math.max(1, Math.ceil(totalActors / 24));

    const companies = companiesData?.success && companiesData.data?.items ? companiesData.data.items : [];
    const totalCompanies = companiesData?.success && typeof companiesData.data?.total === 'number' ? companiesData.data.total : 0;
    const companyTotalPages = Math.max(1, Math.ceil(totalCompanies / 24));

    // Reset tab page when search query changes
    useEffect(() => {
        setActorPage(1);
        setCompanyPage(1);
        setSearchTab('movies');
    }, [filters.search]);

    // Sync search when URL search query changes (e.g. from Header search)
    useEffect(() => {
        if (initialSearchQuery !== filters.search) {
            setFilters(prev => ({ ...prev, search: initialSearchQuery }));
            setCurrentPage(1);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialSearchQuery]);

    // Check if user has applied additional filters beyond initial
    const isOnlyInitialFilters = isUsingOnlyInitialFilters(filters, initialFilters, initialSearchQuery);

    const hasAdditionalFilters = hasActiveFilters(filters);
    const activeFilterCount = countActiveFilters(filters);
    const hasActiveFiltersOrSearch = hasAdditionalFilters || !!filters.search || !!filters.type;

    // React Query to fetch movies based on filters and pagination
    const { data: queryData, isLoading: isQueryLoading } = useQuery({
        queryKey: ['movies-filter', { apiEndpoint, filters, currentPage }],
        queryFn: async () => {
            // Normalize a raw API movie to always include slug, matching the SSR map in page.tsx.
            // This prevents intermittent missing slug when client fetches overwrite SSR initialData.
            const normalizeMovie = (m: any): Movie => ({
                ...m,
                slug: m.slug ?? undefined,
                id: m.id,
                title: m.title,
                posterUrl: m.posterUrl || m.poster_path || '',
                backdropUrl: m.backdropUrl || m.backdrop_path,
                rating: m.rating ?? 0,
                genres: m.genres || [],
                mediaType: m.mediaType || 'movie',
            });

            // When only type is active, use the dedicated type API (mapped to KKPhim's danh-sach API)
            const onlyType = !!filters.type && !filters.search && !filters.genres.length && !filters.countries.length && !filters.languages.length && !filters.sort && !filters.rating && !filters.year && filters.yearRange[0] === FILTER_DEFAULTS.YEAR_FROM && filters.yearRange[1] === FILTER_DEFAULTS.YEAR_TO;
            if (onlyType) {
                const limit = isMobile ? 9 : 18;
                const response = await apiClient.getMoviesByType(filters.type!, currentPage, limit);
                if (response.success && response.data) {
                    const moviesList = (response.data as any[]).map(normalizeMovie);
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
                        isUsingFilterApi: true,
                    };
                }
            }

            if (hasActiveFiltersOrSearch || !apiEndpoint) {
                const response = await apiClient.filterMovies({
                    search: filters.search || undefined,
                    genres: filters.genres.length > 0 ? filters.genres : undefined,
                    countries: filters.countries.length > 0 ? filters.countries : undefined,
                    yearFrom: filters.yearRange[0] !== FILTER_DEFAULTS.YEAR_FROM ? filters.yearRange[0] : undefined,
                    yearTo: filters.yearRange[1] !== FILTER_DEFAULTS.YEAR_TO ? filters.yearRange[1] : undefined,
                    year: filters.year,
                    languages: filters.languages.length > 0 ? filters.languages : undefined,
                    type: filters.type,
                    sort: filters.sort,
                    rating: filters.rating,
                    page: currentPage,
                    limit: isMobile ? 9 : FILTER_DEFAULTS.PAGE_LIMIT,
                });

                if (response.success && response.data) {
                    let calcTotalPages = 1;
                    const limit = isMobile ? 9 : FILTER_DEFAULTS.PAGE_LIMIT;
                    const normalizedData = (response.data as any[]).map(normalizeMovie);
                    if (response.pagination?.totalPages) {
                        calcTotalPages = response.pagination.totalPages;
                    } else if (normalizedData.length >= limit) {
                        calcTotalPages = currentPage + 1;
                    } else if (normalizedData.length > 0) {
                        calcTotalPages = currentPage;
                    }

                    return {
                        movies: normalizedData,
                        totalPages: calcTotalPages,
                        totalResults: response.pagination?.total !== undefined ? response.pagination.total : normalizedData.length,
                        isUsingFilterApi: true,
                    };
                }
            } else if (apiEndpoint) {
                const limit = isMobile ? 9 : 18;
                const response = await apiClient.get(`${apiEndpoint}?page=${currentPage}&limit=${limit}`);
                if (response.success && response.data) {
                    const moviesList = (response.data as any[]).map(normalizeMovie);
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
        const params = new URLSearchParams();
        if (newFilters.search) params.set('search', newFilters.search);
        if (newFilters.genres?.length) params.set('genres', newFilters.genres.join(','));
        if (newFilters.countries?.length) params.set('countries', newFilters.countries.join(','));
        if (newFilters.yearRange[0] !== FILTER_DEFAULTS.YEAR_FROM || newFilters.yearRange[1] !== FILTER_DEFAULTS.YEAR_TO) {
            params.set('yearFrom', String(newFilters.yearRange[0]));
            params.set('yearTo', String(newFilters.yearRange[1]));
        }
        if (newFilters.languages?.length) params.set('languages', newFilters.languages.join(','));
        if (newFilters.sort) params.set('sort', newFilters.sort);
        if (newFilters.rating) params.set('rating', String(newFilters.rating));
        if (newFilters.type) params.set('type', newFilters.type);
        
        params.set('page', '1');
        const targetPath = pathname.includes('/page/') ? baseUrl : pathname;
        router.push(`${targetPath}?${params.toString()}`);
    };

    const handlePageChange = (page: number) => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        
        // Nếu bật useRoutePagination và người dùng không dùng thêm bộ lọc nào, dùng thư mục page tĩnh
        if (useRoutePagination && isOnlyInitialFilters) {
            if (page === 1) {
                router.push(baseUrl);
            } else {
                router.push(`${baseUrl}/page/${page}`);
            }
        } else {
            // Ngược lại, dùng Query Params để Server/Client tự lọc động
            const params = new URLSearchParams(searchParams ? searchParams.toString() : '');
            params.set('page', String(page));
            // Đảm bảo không dính hậu tố /page/.. trên URL nếu dùng query
            const targetPath = pathname.includes('/page/') ? baseUrl : pathname;
            router.push(`${targetPath}?${params.toString()}`);
        }
    };

    return (
        <div className="min-h-screen bg-[#0a0a0a] pt-16 lg:pt-20 relative overflow-hidden">
            {!hideSpotlight && <StageSpotlight color={spotlightColor} intensity="high" />}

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
                                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-3">
                                    {pageTitle}
                                </h1>
                                <div className="flex items-center gap-2 text-sm text-zinc-400">
                                    {isLoading ? (
                                        <span>Đang tải...</span>
                                    ) : (
                                        <>
                                            <span className="font-medium text-white">
                                                {searchTab === 'movies' ? totalResults : searchTab === 'actors' ? totalActors : totalCompanies}
                                            </span>
                                            <span>{searchTab === 'movies' ? 'phim' : searchTab === 'actors' ? 'diễn viên' : 'nhà sản xuất'}</span>
                                            {searchTab === 'movies' && enablePagination && totalPages > 1 && (
                                                <>
                                                    <span className="text-zinc-600">•</span>
                                                    <span>Trang {currentPage} / {totalPages}</span>
                                                </>
                                            )}
                                            {searchTab === 'actors' && actorTotalPages > 1 && (
                                                <>
                                                    <span className="text-zinc-600">•</span>
                                                    <span>Trang {actorPage} / {actorTotalPages}</span>
                                                </>
                                            )}
                                            {searchTab === 'companies' && companyTotalPages > 1 && (
                                                <>
                                                    <span className="text-zinc-600">•</span>
                                                    <span>Trang {companyPage} / {companyTotalPages}</span>
                                                </>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>
 
                            {/* New Mobile Filter Button - Visible right next to title on mobile */}
                            {searchTab === 'movies' && (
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
                            )}
                        </div>
                    </div>

                    {/* Unified Search Tabs */}
                    {baseUrl === '/search' && (
                        <div className="flex items-center gap-2 border-b border-white/5 pb-4">
                            <button
                                onClick={() => setSearchTab('movies')}
                                className={`px-6 py-2 rounded-2xl font-medium transition-all text-sm ${
                                    searchTab === 'movies'
                                        ? 'bg-white text-black'
                                        : 'bg-zinc-800 text-zinc-400 hover:text-white'
                                }`}
                            >
                                Phim
                            </button>
                            <button
                                onClick={() => setSearchTab('actors')}
                                className={`px-6 py-2 rounded-2xl font-medium transition-all text-sm ${
                                    searchTab === 'actors'
                                        ? 'bg-white text-black'
                                        : 'bg-zinc-800 text-zinc-400 hover:text-white'
                                }`}
                            >
                                Diễn viên
                            </button>
                            <button
                                onClick={() => setSearchTab('companies')}
                                className={`px-6 py-2 rounded-2xl font-medium transition-all text-sm ${
                                    searchTab === 'companies'
                                        ? 'bg-white text-black'
                                        : 'bg-zinc-800 text-zinc-400 hover:text-white'
                                }`}
                            >
                                Nhà sản xuất
                            </button>
                        </div>
                    )}
 
                    {/* Desktop Filter Bar */}
                    {searchTab === 'movies' && !isMobile && (
                        <div className="hidden lg:block">
                            <FilterBar
                                filters={filters}
                                onFilterChange={handleFilterChange}
                            />
                        </div>
                    )}
                </div>

                {/* Loading State Overlay */}
                {searchTab === 'movies' && isLoading && (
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
                {searchTab === 'movies' && (
                    <>
                        <AnimatePresence mode="wait">
                            {!isLoading && movies.length > 0 && (
                                <motion.div
                                    key="grid"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    transition={{ duration: 0.3 }}
                                >
                                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-2 lg:gap-5">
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
                    </>
                )}

                {/* Actors Grid */}
                {searchTab === 'actors' && (
                    <div className="space-y-8 animate-in fade-in duration-300">
                        {isLoadingActors ? (
                            <div className="flex items-center justify-center min-h-[300px]">
                                <div className="w-8 h-8 border-4 border-white/20 border-t-white rounded-full animate-spin" />
                            </div>
                        ) : actors.length === 0 ? (
                            <div className="text-center py-20 text-zinc-500 text-sm">
                                Không tìm thấy diễn viên nào phù hợp.
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2 sm:gap-4 lg:gap-5">
                                    {actors.map((actor: any) => (
                                        <NavigationLink
                                            key={actor.id}
                                            href={`/actors/${actor.id}`}
                                            className="group relative aspect-[3/4] w-full rounded-lg overflow-hidden transition-all duration-300 hover:scale-105 cursor-pointer shadow-md"
                                        >
                                            <div className="absolute inset-0 z-0">
                                                {actor.profileUrl ? (
                                                    <img
                                                        src={actor.profileUrl}
                                                        alt={actor.name}
                                                        className="w-full h-full object-cover object-top transition-all duration-300 group-hover:brightness-110"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full relative">
                                                        <CinematicFallback />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/95 via-black/50 to-transparent z-10 transition-colors duration-300 group-hover:from-red-950/95" />
                                            <div className="absolute bottom-0 left-0 right-0 p-3 z-20 flex flex-col justify-end min-h-[50%]">
                                                <h3 className="font-extrabold text-white text-xs sm:text-sm leading-tight line-clamp-2 text-center group-hover:text-white transition-colors">
                                                    {actor.name}
                                                </h3>
                                                <span className="text-[9px] uppercase font-bold tracking-widest text-zinc-400 text-center mt-1 opacity-80">
                                                    {actor.knownForDepartment || 'Acting'}
                                                </span>
                                            </div>
                                        </NavigationLink>
                                    ))}
                                </div>

                                {actorTotalPages > 1 && (
                                    <div className="mt-8">
                                        <SimplePagination
                                            currentPage={actorPage}
                                            totalPages={actorTotalPages}
                                            onPageChange={(page) => {
                                                window.scrollTo({ top: 0, behavior: 'smooth' });
                                                setActorPage(page);
                                            }}
                                            isLoading={isLoadingActors}
                                        />
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}

                {/* Companies Grid */}
                {searchTab === 'companies' && (
                    <div className="space-y-8 animate-in fade-in duration-300">
                        {isLoadingCompanies ? (
                            <div className="flex items-center justify-center min-h-[300px]">
                                <div className="w-8 h-8 border-4 border-white/20 border-t-white rounded-full animate-spin" />
                            </div>
                        ) : companies.length === 0 ? (
                            <div className="text-center py-20 text-zinc-500 text-sm">
                                Không tìm thấy nhà sản xuất nào phù hợp.
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2 sm:gap-4 lg:gap-5">
                                    {companies.map((company: any) => (
                                        <NavigationLink
                                            key={company.id}
                                            href={`/production-companies/${company.id}`}
                                            className="group flex flex-col items-center bg-zinc-900/30 border border-white/10 hover:border-white rounded-lg p-3 transition-all duration-300 hover:-translate-y-1 cursor-pointer"
                                        >
                                            <div className="w-full aspect-[4/3] relative flex items-center justify-center bg-white rounded border border-white/5 p-3 mb-3 shadow-[0_0_15px_rgba(255,255,255,0.05)] transition-all group-hover:shadow-[0_0_20px_rgba(255,255,255,0.15)]">
                                                {company.logoUrl ? (
                                                    <img
                                                        src={company.logoUrl}
                                                        alt={company.name}
                                                        className="w-full h-full object-contain filter transition-all group-hover:scale-105"
                                                    />
                                                ) : (
                                                    <Building2 className="w-8 h-8 text-zinc-300 group-hover:text-zinc-500 transition-colors" />
                                                )}
                                            </div>
                                            <h3 className="font-bold text-center text-xs sm:text-sm text-white group-hover:text-red-500 transition-colors line-clamp-2 w-full">
                                                {company.name}
                                            </h3>
                                            {company.originCountry && (
                                                <span className="text-[9px] bg-zinc-800 text-zinc-400 font-extrabold uppercase tracking-widest px-2 py-0.5 rounded mt-1 border border-white/5 group-hover:border-white/20 transition-all">
                                                    {company.originCountry}
                                                </span>
                                            )}
                                        </NavigationLink>
                                    ))}
                                </div>

                                {companyTotalPages > 1 && (
                                    <div className="mt-12">
                                        <SimplePagination
                                            currentPage={companyPage}
                                            totalPages={companyTotalPages}
                                            onPageChange={(page) => {
                                                window.scrollTo({ top: 0, behavior: 'smooth' });
                                                setCompanyPage(page);
                                            }}
                                            isLoading={isLoadingCompanies}
                                        />
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
