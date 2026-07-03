'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { MoviesGrid } from '@/features/movies';
import { SimplePagination } from '@/features/movies/components/simple-pagination';
import { apiClient } from '@/shared/lib/api';
import { useQuery } from '@tanstack/react-query';
import { cn } from '@/shared/lib/utils';
import { FilterBar } from '@/features/movies/components/filter-bar';
import { FilterState, FILTER_DEFAULTS, hasActiveFilters } from '@/shared/constants/filter-options';

interface SeriesPageClientProps {
    categoriesWithData: any[];
}

const defaultFilters: FilterState = {
    search: '',
    genres: [],
    countries: [],
    yearRange: [FILTER_DEFAULTS.YEAR_FROM, FILTER_DEFAULTS.YEAR_TO] as [number, number],
    languages: [],
    type: undefined,
    sort: 'newest',
    rating: undefined,
    year: undefined
};

export function SeriesPageClient({ categoriesWithData }: SeriesPageClientProps) {
    const searchParams = useSearchParams();
    const typeParam = searchParams.get('type');
    
    const getInitialIndex = () => {
        if (typeParam) {
            const index = categoriesWithData.findIndex(c => c.slug === typeParam);
            if (index !== -1) return index;
        }
        return 0;
    };

    const [selectedIndex, setSelectedIndex] = useState(getInitialIndex());
    const [currentPage, setCurrentPage] = useState(1);
    const [filters, setFilters] = useState<FilterState>(defaultFilters);

    useEffect(() => {
        if (typeParam) {
            const index = categoriesWithData.findIndex(c => c.slug === typeParam);
            if (index !== -1 && index !== selectedIndex) {
                setSelectedIndex(index);
                setCurrentPage(1);
                setFilters(defaultFilters);
            }
        }
    }, [typeParam, categoriesWithData]);

    const activeCategory = categoriesWithData[selectedIndex];

    // Fetch movies for the selected category and page
    const { data: queryData, isLoading } = useQuery({
        queryKey: ['series-movies', activeCategory.slug, currentPage, filters],
        queryFn: async () => {
            const limit = 18;
            let response;
            
            if (hasActiveFilters(filters)) {
                response = await apiClient.filterMovies({
                    ...filters,
                    type: filters.type || activeCategory.slug,
                    page: currentPage,
                    limit
                });
            } else {
                response = await apiClient.getMoviesByType(activeCategory.slug, currentPage, limit);
            }

            if (response.success && response.data) {
                let calcTotalPages = 1;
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
                };
            }
            return { movies: [], totalPages: 1 };
        },
        initialData: () => {
            if (currentPage === 1 && !hasActiveFilters(filters) && activeCategory.slug === 'phim-bo' && activeCategory.allMovies) {
                return {
                    movies: activeCategory.allMovies,
                    totalPages: activeCategory.totalPages > 1 ? activeCategory.totalPages : (activeCategory.allMovies.length >= 16 ? 2 : 1),
                };
            }
            return undefined;
        },
    });

    const movies = queryData?.movies || [];
    const totalPages = queryData?.totalPages || 1;

    const handleCategoryChange = (index: number) => {
        setSelectedIndex(index);
        setCurrentPage(1);
        setFilters(defaultFilters);
    };

    const handlePageChange = (page: number) => {
        // Find the grid top and scroll smoothly
        const gridElement = document.getElementById('series-movie-grid');
        if (gridElement) {
            const headerOffset = 100;
            const elementPosition = gridElement.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.scrollY - headerOffset;
            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
        }
        setCurrentPage(page);
    };

    return (
        <div className="relative">
            <div className="w-full max-w-[2000px] mx-auto relative z-10 px-4 sm:px-6 lg:px-8 pt-24 lg:pt-32 pb-12" id="series-movie-grid">
                <div className="mb-6 flex flex-col gap-6">
                    <h2 className="text-xl lg:text-3xl font-black text-white uppercase tracking-widest border-l-4 border-[#ff2020] pl-4 shadow-black drop-shadow-lg leading-tight">
                        {activeCategory.name} Mới Nhất
                    </h2>

                    <div className="w-full">
                        <FilterBar 
                            filters={filters} 
                            onFilterChange={(newFilters) => {
                                setFilters(newFilters);
                                setCurrentPage(1);
                            }} 
                        />
                    </div>

                    <div className={cn("transition-opacity duration-300 min-h-[400px]", isLoading && "opacity-50 pointer-events-none")}>
                        <MoviesGrid key={`${activeCategory.slug}-${currentPage}`} initialMovies={movies} />
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="mt-8 mb-12">
                            <SimplePagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                onPageChange={handlePageChange}
                                isLoading={isLoading}
                            />
                        </div>
                    )}
                    
                    {!isLoading && movies.length === 0 && (
                        <div className="text-center text-zinc-500 py-12">
                            Chưa có phim nào trong mục này.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
