'use client';

import { useState, useEffect } from 'react';
import { Search, X, SlidersHorizontal, Check } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import {
    FilterState,
    GENRES,
    COUNTRIES,
    LANGUAGES,
    FILTER_DEFAULTS,
    hasActiveFilters,
    countActiveFilters
} from '@/shared/constants/filter-options';

interface FilterSidebarProps {
    filters: FilterState;
    onFilterChange: (filters: FilterState) => void;
    onApply?: () => void; // Optional callback when filters are applied
    className?: string;
}

// Constants moved to shared/constants/filter-options.ts

interface FilterOptionItemProps {
    label: string;
    isActive: boolean;
    onClick: () => void;
}

function FilterOptionItem({ label, isActive, onClick }: FilterOptionItemProps) {
    return (
        <button
            onClick={onClick}
            className={cn(
                "group flex items-center gap-3 w-full px-3 py-2 rounded-xl transition-all duration-300",
                isActive
                    ? "bg-white/10 text-white"
                    : "text-gray-400 hover:bg-white/5 hover:text-white"
            )}
        >
            <div className={cn(
                "w-4 h-4 rounded-full border flex items-center justify-center transition-all duration-300 shrink-0",
                isActive 
                    ? "bg-white border-white shadow-[0_0_10px_rgba(255,255,255,0.3)]" 
                    : "border-white/20 group-hover:border-white/40"
            )}>
                {isActive && <div className="w-1.5 h-1.5 bg-black rounded-full" />}
            </div>

            <span className={cn(
                "text-sm font-medium transition-colors",
                isActive ? "text-white" : "group-hover:text-white"
            )}>
                {label}
            </span>
        </button>
    );
}

export function FilterSidebar({ filters, onFilterChange, onApply, className }: FilterSidebarProps) {
    const [localFilters, setLocalFilters] = useState<FilterState>(filters);
    const [isExpanded, setIsExpanded] = useState({
        genres: true,
        countries: false,
        language: false,
        year: true,
    });

    const updateFilter = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
        setLocalFilters(prev => ({ ...prev, [key]: value }));
    };

    // Sync local filters with parent if parent filters change (e.g. from URL)
    useEffect(() => {
        setLocalFilters(filters);
    }, [filters]);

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
        if (onApply) onApply();
    };

    const resetFilters = () => {
        const defaults = {
            search: '',
            genres: [],
            countries: [],
            yearRange: [FILTER_DEFAULTS.YEAR_FROM, FILTER_DEFAULTS.YEAR_TO] as [number, number],
            languages: [],
        };
        setLocalFilters(defaults);
        onFilterChange(defaults);
    };

    const isChanged = JSON.stringify(localFilters) !== JSON.stringify(filters);
    const isFilterActive = hasActiveFilters(localFilters);

    return (
        <aside className={cn(
            "h-full flex flex-col bg-transparent overflow-hidden",
            className
        )}>
            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto scrollbar-none p-6 pb-24">
            {/* Header */}
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-5 h-5 text-gray-400" />
                    <h2 className="text-lg font-semibold text-white">Bộ Lọc</h2>
                </div>
            </div>

            {/* Search Input */}
            <div className="mb-6">
                <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-white transition-colors" />
                    <input
                        type="text"
                        value={localFilters.search}
                        onChange={(e) => updateFilter('search', e.target.value)}
                        placeholder="Tìm kiếm phim, diễn viên..."
                        className="w-full bg-white/5 text-white pl-10 pr-10 py-3 rounded-2xl border border-white/5 focus:border-white/20 focus:outline-none transition-all text-sm placeholder:text-gray-600"
                    />
                    {localFilters.search && (
                        <button
                            onClick={() => updateFilter('search', '')}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>

            <div className="space-y-4">
                {/* Genre Filter */}
                <FilterSection
                    title="Thể loại"
                    isExpanded={isExpanded.genres}
                    onToggle={() => setIsExpanded({ ...isExpanded, genres: !isExpanded.genres })}
                    count={localFilters.genres.length}
                >
                    <div className="flex flex-col gap-0.5">
                        {GENRES.map((genre) => (
                            <FilterOptionItem
                                key={genre.slug}
                                label={genre.name}
                                isActive={localFilters.genres.includes(genre.slug)}
                                onClick={() => toggleArrayFilter('genres', genre.slug)}
                            />
                        ))}
                    </div>
                </FilterSection>

                {/* Country Filter */}
                <FilterSection
                    title="Quốc gia"
                    isExpanded={isExpanded.countries}
                    onToggle={() => setIsExpanded({ ...isExpanded, countries: !isExpanded.countries })}
                    count={localFilters.countries.length}
                >
                    <div className="flex flex-col gap-0.5">
                        {COUNTRIES.map((country) => (
                            <FilterOptionItem
                                key={country.slug}
                                label={country.name}
                                isActive={localFilters.countries.includes(country.slug)}
                                onClick={() => toggleArrayFilter('countries', country.slug)}
                            />
                        ))}
                    </div>
                </FilterSection>

                {/* Year Range Filter */}
                <FilterSection
                    title="Năm phát hành"
                    isExpanded={isExpanded.year}
                    onToggle={() => setIsExpanded({ ...isExpanded, year: !isExpanded.year })}
                >
                    <div className="grid grid-cols-2 gap-3 mt-2">
                        <div>
                            <label className="text-gray-400 text-[10px] uppercase tracking-wider mb-1.5 block">Từ</label>
                            <input
                                type="number"
                                min="1900"
                                max="2030"
                                value={localFilters.yearRange[0]}
                                onChange={(e) => {
                                    const value = parseInt(e.target.value) || FILTER_DEFAULTS.YEAR_FROM;
                                    updateFilter('yearRange', [value, localFilters.yearRange[1]]);
                                }}
                                className="w-full bg-[#1a1a1a] text-white px-3 py-2.5 rounded-xl border border-white/10 focus:border-white/20 focus:outline-none text-sm"
                            />
                        </div>
                        <div>
                            <label className="text-gray-400 text-[10px] uppercase tracking-wider mb-1.5 block">Đến</label>
                            <input
                                type="number"
                                min="1900"
                                max="2030"
                                value={localFilters.yearRange[1]}
                                onChange={(e) => {
                                    const value = parseInt(e.target.value) || FILTER_DEFAULTS.YEAR_TO;
                                    updateFilter('yearRange', [localFilters.yearRange[0], value]);
                                }}
                                className="w-full bg-[#1a1a1a] text-white px-3 py-2.5 rounded-xl border border-white/10 focus:border-white/20 focus:outline-none text-sm"
                            />
                        </div>
                    </div>
                </FilterSection>

                {/* Language Filter */}
                <FilterSection
                    title="Ngôn ngữ"
                    isExpanded={isExpanded.language}
                    onToggle={() => setIsExpanded({ ...isExpanded, language: !isExpanded.language })}
                    count={localFilters.languages.length}
                >
                    <div className="flex flex-col gap-0.5">
                        {LANGUAGES.map((language) => (
                            <FilterOptionItem
                                key={language.slug}
                                label={language.name}
                                isActive={localFilters.languages.includes(language.slug)}
                                onClick={() => toggleArrayFilter('languages', language.slug)}
                            />
                        ))}
                    </div>
                </FilterSection>
            </div>
          </div>

            {/* Sticky Action Buttons */}
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a] to-transparent pt-12">
                <div className="flex gap-2">
                    <button
                        onClick={resetFilters}
                        disabled={!isFilterActive}
                        className={cn(
                            "flex-1 py-3 px-2 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 border whitespace-nowrap text-xs",
                            isFilterActive
                                ? "bg-white/5 border-white/10 text-white hover:bg-white/10 active:scale-95"
                                : "bg-transparent border-white/5 text-gray-600 cursor-not-allowed"
                        )}
                    >
                        <span>Thiết lập lại</span>
                    </button>
                    <button
                        onClick={handleApply}
                        disabled={!isChanged}
                        className={cn(
                            "flex-[2] py-3.5 px-2 rounded-2xl font-black transition-all duration-300 flex items-center justify-center gap-2 shadow-[0_0_30px_rgba(255,255,255,0.1)] whitespace-nowrap text-xs uppercase tracking-widest",
                            isChanged
                                ? "bg-white text-black hover:bg-gray-200 active:scale-95"
                                : "bg-white/10 text-gray-500 cursor-not-allowed"
                        )}
                    >
                        <span>Áp dụng bộ lọc</span>
                    </button>
                </div>
            </div>
        </aside>
    );
}

interface FilterSectionProps {
    title: string;
    isExpanded: boolean;
    onToggle: () => void;
    count?: number;
    children: React.ReactNode;
}

function FilterSection({ title, isExpanded, onToggle, count, children }: FilterSectionProps) {
    return (
        <div className="border-b border-white/5 pb-4 last:border-0 last:pb-0">
            <button
                onClick={onToggle}
                className="w-full flex items-center justify-between mb-2 text-white hover:text-gray-300 transition-colors group"
            >
                <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-gray-400 group-hover:text-white transition-colors uppercase tracking-widest">{title}</span>
                    {count !== undefined && count > 0 && (
                        <span className="text-[10px] items-center flex justify-center w-5 h-5 bg-white text-black font-bold rounded-full">
                            {count}
                        </span>
                    )}
                </div>
                <motion.div
                    animate={{ rotate: isExpanded ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                >
                    <svg
                        className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </motion.div>
            </button>
            <AnimatePresence initial={false}>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="overflow-hidden"
                    >
                        <div className="pt-1">
                            {children}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
