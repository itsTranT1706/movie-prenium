'use client';

import { useState, useEffect } from 'react';
import { Search, X, RotateCcw, SlidersHorizontal, ArrowRight, ChevronUp, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/shared/lib/utils';
import { 
    GENRES, 
    COUNTRIES, 
    MOVIE_TYPES,
    YEARS,
    FILTER_DEFAULTS,
    FilterState,
    hasActiveFilters,
    LANGUAGES
} from '@/shared/constants/filter-options';

interface FilterBarProps {
    filters: FilterState;
    onFilterChange: (filters: FilterState) => void;
    className?: string;
}

export function FilterBar({ filters, onFilterChange, className }: FilterBarProps) {
    const [localFilters, setLocalFilters] = useState<FilterState>(filters);
    const [isOpen, setIsOpen] = useState(false);

    // Sync local filters with parent
    useEffect(() => {
        setLocalFilters(filters);
    }, [filters]);

    const updateFilter = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
        setLocalFilters(prev => ({ ...prev, [key]: value }));
    };

    const toggleArrayFilter = (key: 'genres' | 'countries' | 'languages', value: string) => {
        setLocalFilters(prev => {
            const current = prev[key];
            const updated = current.includes(value)
                ? current.filter((item) => item !== value)
                : [...current, value];
            return { ...prev, [key]: updated };
        });
    };

    const handleApply = () => {
        onFilterChange(localFilters);
    };

    const resetFilters = () => {
        const defaults: FilterState = {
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
        setLocalFilters(defaults);
        onFilterChange(defaults);
    };

    const isFilterActive = hasActiveFilters(localFilters);

    return (
        <div className={cn("w-full space-y-4", className)}>
            {/* Toggle Button */}
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className={cn(
                    "flex items-center gap-2 px-4 py-1.5 transition-colors border text-sm font-bold uppercase tracking-wider",
                    isOpen 
                        ? "bg-white text-black border-white shadow-lg" 
                        : "bg-black border-white/60 text-white hover:bg-white/10"
                )}
            >
                <SlidersHorizontal className={cn("w-4 h-4 transition-transform duration-300", isOpen && "text-black")} />
                <span>Bộ lọc</span>
                <ChevronDown className={cn("w-4 h-4 transition-transform duration-300", isOpen && "rotate-180")} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                        className="overflow-hidden"
                    >
                        <div className="bg-[#111111]/90 backdrop-blur-3xl border border-solid border-white/20 rounded-md shadow-2xl overflow-hidden">
                            {/* Simple Minimalist Header */}
                            <div className="px-4 md:px-5 py-3 md:py-4 border-b border-solid border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                                <div className="flex items-center gap-2 shrink-0">
                                    <SlidersHorizontal className="w-4 h-4 text-white" />
                                    <span className="text-sm font-bold text-white whitespace-nowrap">Tùy chỉnh bộ lọc</span>
                                </div>
                                
                                <div className="relative w-full md:max-w-xs md:ml-auto">
                                    <Search className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-500" />
                                    <input
                                        type="text"
                                        value={localFilters.search}
                                        onChange={(e) => updateFilter('search', e.target.value)}
                                        placeholder="Tìm tên phim..."
                                        className="w-full bg-white/5 text-sm text-white pl-8 md:pl-9 pr-8 md:pr-9 py-2 md:py-2 rounded-md border border-solid border-white/10 focus:border-white/30 focus:outline-none transition-all placeholder:text-gray-600"
                                    />
                                    {localFilters.search && (
                                        <button onClick={() => updateFilter('search', '')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white p-1">
                                            <X className="w-3 h-3" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="p-5 space-y-3.5">
                                {/* Quốc gia */}
                                <FilterRow label="Quốc gia">
                                    <FilterOption
                                        label="Tất cả"
                                        isActive={localFilters.countries.length === 0}
                                        onClick={() => updateFilter('countries', [])}
                                    />
                                    {COUNTRIES.map(c => (
                                        <FilterOption
                                            key={c.slug}
                                            label={c.name}
                                            isActive={localFilters.countries.includes(c.slug)}
                                            onClick={() => toggleArrayFilter('countries', c.slug)}
                                        />
                                    ))}
                                </FilterRow>

                                {/* Thể loại */}
                                <FilterRow label="Thể loại">
                                    <FilterOption
                                        label="Tất cả"
                                        isActive={localFilters.genres.length === 0}
                                        onClick={() => updateFilter('genres', [])}
                                    />
                                    {GENRES.map(g => (
                                        <FilterOption
                                            key={g.slug}
                                            label={g.name}
                                            isActive={localFilters.genres.includes(g.slug)}
                                            onClick={() => toggleArrayFilter('genres', g.slug)}
                                        />
                                    ))}
                                </FilterRow>

                                 {/* Loại phim */}
                                <FilterRow label="Loại phim">
                                    <FilterOption
                                        label="Tất cả"
                                        isActive={!localFilters.type}
                                        onClick={() => updateFilter('type', undefined)}
                                    />
                                    {MOVIE_TYPES.map(t => (
                                        <FilterOption
                                            key={t.slug}
                                            label={t.name}
                                            isActive={localFilters.type === t.slug}
                                            onClick={() => updateFilter('type', t.slug)}
                                        />
                                    ))}
                                </FilterRow>
                                 {/* Ngôn ngữ */}
                                <FilterRow label="Ngôn ngữ">
                                    <FilterOption
                                        label="Tất cả"
                                        isActive={localFilters.languages.length === 0}
                                        onClick={() => updateFilter('languages', [])}
                                    />
                                    {LANGUAGES.map(t => (
                                        <FilterOption
                                            key={t.slug}
                                            label={t.name}
                                            isActive={localFilters.languages.includes(t.slug)}
                                            onClick={() => toggleArrayFilter('languages', t.slug)}
                                        />
                                    ))}
                                </FilterRow>

                                {/* Năm sản xuất */}
                                <FilterRow label="Năm">
                                    <FilterOption
                                        label="Tất cả"
                                        isActive={!localFilters.year}
                                        onClick={() => updateFilter('year', undefined)}
                                    />
                                    {YEARS.map(y => (
                                        <FilterOption
                                            key={y}
                                            label={y.toString()}
                                            isActive={localFilters.year === y}
                                            onClick={() => updateFilter('year', y)}
                                        />
                                    ))}
                                </FilterRow>

                            </div>

                            {/* Bottom Actions */}
                            <div className="px-4 md:px-5 py-3 md:py-4 bg-white/[0.02] border-t border-solid border-white/10 flex flex-wrap items-center gap-2 md:gap-3">
                                <button
                                    onClick={handleApply}
                                    className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 md:px-6 py-2 md:py-2 bg-white hover:bg-zinc-200 text-black font-semibold rounded-md transition-all active:scale-95 shadow-[0_0_20px_rgba(255,255,255,0.05)] text-sm whitespace-nowrap"
                                >
                                    Lọc kết quả
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                                
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="flex-1 md:flex-none px-4 md:px-6 py-2 md:py-2 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-md border border-solid border-white/20 transition-all text-sm whitespace-nowrap"
                                >
                                    Đóng
                                </button>

                                {isFilterActive && (
                                    <button
                                        onClick={resetFilters}
                                        className="w-full md:w-auto md:ml-auto mt-2 md:mt-0 flex items-center justify-center md:justify-start gap-2 text-sm font-semibold text-gray-500 hover:text-white transition-colors py-1 md:py-0"
                                    >
                                        <RotateCcw className="w-3 h-3" />
                                        Reset Filters
                                    </button>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function FilterRow({ label, children }: { label: string, children: React.ReactNode }) {
    return (
        <div className="border-b border-solid border-white/10 pb-3 last:border-0 last:pb-0">
            <span className="text-sm font-semibold text-white/60 w-28 shrink-0 mt-0.5 block mb-1">{label}</span>
            <div className="flex flex-wrap gap-x-2 gap-y-1.5">
                {children}
            </div>
        </div>
    );
}

function FilterOption({ label, isActive, onClick }: { label: string, isActive: boolean, onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className={cn(
                "text-sm font-medium transition-all relative py-1 px-2.5 rounded-md",
                isActive 
                    ? "text-white bg-white/20" 
                    : "text-gray-500 hover:text-white hover:bg-white/5"
            )}
        >
            {label}
            {isActive && (
                <motion.div 
                    layoutId="activeFilter"
                    className="absolute -bottom-1 left-2.5 right-2.5 h-0.5 bg-white rounded-full"
                />
            )}
        </button>
    );
}
