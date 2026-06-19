'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SeriesHeroCarousel } from '@/features/movies/components/series-hero-carousel';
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
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [filters, setFilters] = useState<FilterState>(defaultFilters);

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
                    type: activeCategory.slug,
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
        setIsDropdownOpen(false);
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
            {/* Minimalist Dropdown Floating Under Header (Desktop) */}
            <div className="absolute top-24 left-4 md:left-12 lg:left-20 z-40 hidden md:block">
                <div className="relative">
                    <button
                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                        className="flex items-center gap-2 bg-black border border-white/60 text-white px-4 py-1.5 hover:bg-white/10 transition-colors text-sm font-bold uppercase tracking-wider"
                    >
                        <span>{activeCategory.name}</span>
                        <ChevronDown className={cn("w-4 h-4 transition-transform duration-300", isDropdownOpen && "rotate-180")} />
                    </button>

                    {isDropdownOpen && (
                        <>
                            <div 
                                className="fixed inset-0 z-40" 
                                onClick={() => setIsDropdownOpen(false)} 
                            />
                            <div className="absolute top-full left-0 mt-1 w-48 bg-black/95 border border-white/20 shadow-2xl z-50 py-1">
                                {categoriesWithData.map((category, idx) => (
                                    <button
                                        key={category.slug}
                                        onClick={() => handleCategoryChange(idx)}
                                        className={cn(
                                            "w-full text-left px-4 py-2.5 text-sm font-semibold transition-colors uppercase tracking-wide",
                                            selectedIndex === idx 
                                                ? "bg-white/10 text-white" 
                                                : "text-zinc-400 hover:text-white hover:bg-white/10"
                                        )}
                                    >
                                        {category.name}
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Mobile Dropdown */}
            <div className="md:hidden mt-20 px-4 relative z-40 mb-4">
                <div className="relative">
                    <button
                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                        className="flex items-center justify-between w-full bg-black border border-white/60 text-white px-4 py-2.5 hover:bg-white/10 transition-colors text-sm font-bold uppercase tracking-wider"
                    >
                        <span>{activeCategory.name}</span>
                        <ChevronDown className={cn("w-4 h-4 transition-transform duration-300", isDropdownOpen && "rotate-180")} />
                    </button>

                    {isDropdownOpen && (
                        <>
                            <div 
                                className="fixed inset-0 z-40" 
                                onClick={() => setIsDropdownOpen(false)} 
                            />
                            <div className="absolute top-full left-0 w-full mt-1 bg-black/95 border border-white/20 shadow-2xl z-50 py-1">
                                {categoriesWithData.map((category, idx) => (
                                    <button
                                        key={category.slug}
                                        onClick={() => handleCategoryChange(idx)}
                                        className={cn(
                                            "w-full text-left px-4 py-3 text-sm font-semibold transition-colors uppercase tracking-wide",
                                            selectedIndex === idx 
                                                ? "bg-white/10 text-white" 
                                                : "text-zinc-400 hover:text-white hover:bg-white/10"
                                        )}
                                    >
                                        {category.name}
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Banner (only passing 1 category so it stays static) */}
            <div className="hidden md:block">
                <SeriesHeroCarousel categories={[activeCategory]} />
            </div>

            <div className="container relative z-10 px-4 md:px-6 md:-mt-12 lg:-mt-20 pb-12" id="series-movie-grid">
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
