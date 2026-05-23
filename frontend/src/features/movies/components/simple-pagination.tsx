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
                "group flex items-center gap-2 px-6 py-2.5 bg-[#141414] text-white rounded-xl border border-white/10 transition-all duration-300 shadow-xl",
                "hover:bg-[#1f1f1f] hover:border-white/20 active:scale-95 disabled:opacity-40 disabled:pointer-events-none disabled:scale-100",
                "font-semibold text-sm tracking-wide"
            )}
        >
            <ChevronLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            <span>Trang Trước</span>
        </button>
    );

    const nextButton = (
        <button
            onClick={handleNext}
            disabled={currentPage >= totalPages || isLoading}
            className={cn(
                "group flex items-center gap-2 px-6 py-2.5 bg-[#141414] text-white rounded-xl border border-white/10 transition-all duration-300 shadow-xl",
                "hover:bg-[#1f1f1f] hover:border-white/20 active:scale-95 disabled:opacity-40 disabled:pointer-events-none disabled:scale-100",
                "font-semibold text-sm tracking-wide"
            )}
        >
            <span>Trang Sau</span>
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </button>
    );

    return (
        <div className="flex items-center justify-center gap-2 mt-12">
            {onPageChange ? prevButton : (
                <Link href={createPageUrl(currentPage - 1)} prefetch={false}>
                    {prevButton}
                </Link>
            )}

            <div className="flex items-center gap-2 mx-4">
                <span className="text-white font-bold text-base md:text-lg">Trang {currentPage}</span>
                <span className="text-gray-600 font-medium">/</span>
                <span className="text-gray-500 font-semibold">{totalPages}</span>
            </div>

            {onPageChange ? nextButton : (
                <Link href={createPageUrl(currentPage + 1)} prefetch={false}>
                    {nextButton}
                </Link>
            )}
        </div>
    );
}
