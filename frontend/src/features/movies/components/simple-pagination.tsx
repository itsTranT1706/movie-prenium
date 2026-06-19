'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import Link from 'next/link';

interface SimplePaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange?: (page: number) => void;
    baseUrl?: string;
    searchParams?: Record<string, string>;
    isLoading?: boolean;
}

export function SimplePagination({
    currentPage,
    totalPages,
    onPageChange,
    baseUrl,
    searchParams = {},
    isLoading = false
}: SimplePaginationProps) {
    const createPageUrl = (page: number) => {
        if (!baseUrl) return '#';
        const params = new URLSearchParams(searchParams);
        params.set('page', page.toString());
        return `${baseUrl}?${params.toString()}`;
    };

    const handlePrev = (e: React.MouseEvent) => {
        if (currentPage <= 1 || isLoading) {
            e.preventDefault();
            return;
        }
        if (onPageChange) {
            e.preventDefault();
            onPageChange(currentPage - 1);
        }
    };

    const handleNext = (e: React.MouseEvent) => {
        if (currentPage >= totalPages || isLoading) {
            e.preventDefault();
            return;
        }
        if (onPageChange) {
            e.preventDefault();
            onPageChange(currentPage + 1);
        }
    };

    if (totalPages <= 1) return null;

    const prevButton = (
        <button
            onClick={handlePrev}
            disabled={currentPage === 1 || isLoading}
            className={cn(
                "group flex items-center justify-center gap-1 pl-2.5 pr-4 h-10 bg-[#141414] text-gray-300 rounded border border-white/20 transition-all duration-300",
                "hover:bg-white/10 hover:text-white hover:border-white/50 active:scale-95 disabled:opacity-40 disabled:pointer-events-none disabled:scale-100",
                "font-bold text-sm"
            )}
        >
            <ChevronLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            <span className="hidden sm:inline">Trước</span>
        </button>
    );

    const nextButton = (
        <button
            onClick={handleNext}
            disabled={currentPage >= totalPages || isLoading}
            className={cn(
                "group flex items-center justify-center gap-1 pr-2.5 pl-4 h-10 bg-[#141414] text-gray-300 rounded border border-white/20 transition-all duration-300",
                "hover:bg-white/10 hover:text-white hover:border-white/50 active:scale-95 disabled:opacity-40 disabled:pointer-events-none disabled:scale-100",
                "font-bold text-sm"
            )}
        >
            <span className="hidden sm:inline">Tiếp</span>
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </button>
    );

    const getVisiblePages = (current: number, total: number) => {
        const delta = 1; // Shows 1 on each side (e.g. 1 ... 4 5 6 ... 10)
        const range = [];
        const rangeWithDots = [];
        let l;

        for (let i = 1; i <= total; i++) {
            if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
                range.push(i);
            }
        }

        for (let i of range) {
            if (l) {
                if (i - l === 2) {
                    rangeWithDots.push(l + 1);
                } else if (i - l !== 1) {
                    rangeWithDots.push('...');
                }
            }
            rangeWithDots.push(i);
            l = i;
        }

        return rangeWithDots;
    };

    const visiblePages = getVisiblePages(currentPage, totalPages);

    return (
        <div className="flex items-center justify-center gap-1 sm:gap-2 mt-8 mb-8">
            {onPageChange ? prevButton : (
                <Link href={createPageUrl(currentPage - 1)} prefetch={false}>
                    {prevButton}
                </Link>
            )}

            <div className="flex items-center gap-1 sm:gap-1.5 mx-1 sm:mx-2">
                {visiblePages.map((page, index) => {
                    if (page === '...') {
                        return (
                            <span key={`dots-${index}`} className="flex items-end justify-center h-10 w-6 sm:w-8 text-gray-500 font-bold tracking-widest pb-2 select-none">
                                ...
                            </span>
                        );
                    }

                    const pageNum = page as number;
                    const isCurrent = pageNum === currentPage;
                    const pageButton = (
                        <button
                            key={pageNum}
                            onClick={(e) => {
                                if (isLoading || isCurrent) {
                                    e.preventDefault();
                                    return;
                                }
                                if (onPageChange) {
                                    e.preventDefault();
                                    onPageChange(pageNum);
                                }
                            }}
                            className={cn(
                                "flex items-center justify-center h-9 w-9 sm:h-10 sm:w-10 text-xs sm:text-sm font-bold rounded transition-all select-none",
                                isCurrent
                                    ? "bg-[#E50914] text-white shadow-md scale-110 border border-transparent z-10"
                                    : "bg-[#141414] text-gray-300 border border-white/20 hover:bg-white/10 hover:text-white hover:border-white/50"
                            )}
                        >
                            {pageNum}
                        </button>
                    );

                    return onPageChange ? pageButton : (
                        <Link key={pageNum} href={createPageUrl(pageNum)} prefetch={false}>
                            {pageButton}
                        </Link>
                    );
                })}
            </div>

            {onPageChange ? nextButton : (
                <Link href={createPageUrl(currentPage + 1)} prefetch={false}>
                    {nextButton}
                </Link>
            )}
        </div>
    );
}
