'use client';

import React from 'react';
import { Plus, Check, X } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { ParticleBurst } from './particle-burst';
import { WatchlistDropdownContent } from './watchlist-dropdown';

interface NetflixTabButtonProps {
    isMovieInAnyList: boolean;
    particles: any[];
    watchlists: any[];
    containingListIds: string[];
    isLoadingLists: boolean;
    isLoadingContaining: boolean;
    isMutating: boolean;
    handleToggleList: (id: string, isAdded: boolean) => void;
    handleCreateList: (name: string, isPublic: boolean) => void;
    onButtonClick: () => void;
    isOpen: boolean;
    onClose: () => void;
    dropdownRef: React.RefObject<HTMLDivElement | null>;
    className?: string;
}

export function NetflixTabButton({
    isMovieInAnyList,
    particles,
    watchlists,
    containingListIds,
    isLoadingLists,
    isLoadingContaining,
    isMutating,
    handleToggleList,
    handleCreateList,
    onButtonClick,
    isOpen,
    onClose,
    dropdownRef,
    className,
}: NetflixTabButtonProps) {
    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={onButtonClick}
                className={cn(
                    "flex flex-col items-center justify-center gap-1.5 px-4 py-2 transition-colors",
                    isMovieInAnyList ? "text-white" : "text-gray-400 hover:text-white",
                    className
                )}
            >
                <div className="relative">
                    {isMovieInAnyList ? <Check className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
                    <ParticleBurst particles={particles} />
                </div>
                <span className="text-[10px] font-medium whitespace-nowrap">Danh sách</span>
            </button>

            {isOpen && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-4 z-[999] w-72 rounded-xl border border-white/10 bg-[#121212]/95 backdrop-blur-md p-4 shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200">
                    <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-3">
                        <span className="text-sm font-semibold text-white">Thêm vào Danh sách</span>
                        <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                    <WatchlistDropdownContent
                        isLoading={isLoadingLists || isLoadingContaining}
                        watchlists={watchlists}
                        containingListIds={containingListIds}
                        handleToggleList={handleToggleList}
                        handleCreateList={handleCreateList}
                        isMutating={isMutating}
                        watchlistsCount={watchlists.length}
                        particles={particles}
                        onClose={onClose}
                    />
                </div>
            )}
        </div>
    );
}