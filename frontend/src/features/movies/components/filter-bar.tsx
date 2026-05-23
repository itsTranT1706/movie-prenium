'use client';

import { useState, useEffect } from 'react';
import { Search, X, RotateCcw, SlidersHorizontal, ArrowRight, ChevronUp, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/shared/lib/utils';
import { 
    GENRES, 
    COUNTRIES, 
    MOVIE_TYPES,
    RATINGS,
    SORT_OPTIONS,
    YEARS,
    FILTER_DEFAULTS,
    FilterState,
    hasActiveFilters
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
                    "flex items-center gap-2 px-5 py-2.5 rounded-md transition-all border",
                    isOpen 
                        ? "bg-white text-black border-white shadow-[0_0_20px_rgba(255,255,255,0.1)]" 
                        : "bg-white/5 border-white/10 text-gray-400 hover:text-white hover:border-white/20"
                )}
            >
                <SlidersHorizontal className={cn("w-4 h-4 transition-transform", isOpen ? "text-black rotate-180" : "text-white")} />
                <span className="text-xs font-bold uppercase tracking-widest">Bộ lọc</span>
                {isOpen ? <ChevronUp className="w-4 h-4 ml-1 opacity-50" /> : <ChevronDown className="w-4 h-4 ml-1 opacity-50" />}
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
                        <div className="bg-[#111111]/90 backdrop-blur-3xl border border-dashed border-white/20 rounded-md shadow-2xl overflow-hidden">
                            {/* Simple Minimalist Header */}
                            <div className="px-8 py-6 border-b border-dashed border-white/10 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <SlidersHorizontal className="w-4 h-4 text-white" />
                                    <span className="text-sm font-bold uppercase tracking-widest text-white">Tùy chỉnh bộ lọc</span>
                                </div>
                                
                                <div className="relative w-full max-w-xs ml-auto">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
                                    <input
                                        type="text"
                                        value={localFilters.search}
                                        onChange={(e) => updateFilter('search', e.target.value)}
                                        placeholder="Tìm tên phim..."
                                        className="w-full bg-white/5 text-xs text-white pl-10 pr-10 py-2.5 rounded-md border border-dashed border-white/10 focus:border-white/30 focus:outline-none transition-all placeholder:text-gray-600"
                                    />
                                    {localFilters.search && (
                                        <button onClick={() => updateFilter('search', '')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white">
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="p-8 space-y-8">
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

                                {/* Xếp hạng */}
                                <FilterRow label="Xếp hạng">
                                    <FilterOption
                                        label="Tất cả"
                                        isActive={!localFilters.rating}
                                        onClick={() => updateFilter('rating', undefined)}
                                    />
                                    {RATINGS.map(r => (
                                        <FilterOption
                                            key={r.slug}
                                            label={r.name}
                                            isActive={localFilters.rating === r.slug}
                                            onClick={() => updateFilter('rating', r.slug)}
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

                                {/* Sắp xếp */}
                                <FilterRow label="Sắp xếp">
                                    {SORT_OPTIONS.map(s => (
                                        <FilterOption
                                            key={s.slug}
                                            label={s.name}
                                            isActive={localFilters.sort === s.slug}
                                            onClick={() => updateFilter('sort', s.slug)}
                                        />
                                    ))}
                                </FilterRow>
                            </div>

                            {/* Bottom Actions */}
                            <div className="px-8 py-6 bg-white/[0.02] border-t border-dashed border-white/10 flex items-center gap-4">
                                <button
                                    onClick={handleApply}
                                    className="flex items-center gap-3 px-8 py-3 bg-white hover:bg-zinc-200 text-black font-bold rounded-md transition-all active:scale-95 shadow-[0_0_30px_rgba(255,255,255,0.1)] text-xs uppercase tracking-wider"
                                >
                                    Lọc kết quả
                                    <ArrowRight className="w-4 h-4" />
                                </button>
                                
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="px-8 py-3 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-md border border-dashed border-white/20 transition-all text-xs uppercase tracking-wider"
                                >
                                    Đóng
                                </button>

                                {isFilterActive && (
                                    <button
                                        onClick={resetFilters}
                                        className="ml-auto flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-gray-500 hover:text-white transition-colors"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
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
        <div className="border-b border-dashed border-white/10 pb-6 last:border-0 last:pb-0">
            <span className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] w-28 shrink-0 mt-2 block mb-4">{label}</span>
            <div className="flex flex-wrap gap-x-8 gap-y-4">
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
                "text-xs font-medium transition-all relative py-1.5 px-3 rounded-md",
                isActive 
                    ? "text-white bg-white/20" 
                    : "text-gray-500 hover:text-white hover:bg-white/5"
            )}
        >
            {label}
            {isActive && (
                <motion.div 
                    layoutId="activeFilter"
                    className="absolute -bottom-1 left-3 right-3 h-0.5 bg-white rounded-full"
                />
            )}
        </button>
    );
}
