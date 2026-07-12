'use client';

import React from 'react';
import { Plus, Check, X } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { ParticleBurst } from './particle-burst';
import { WatchlistDropdownContent } from './watchlist-dropdown';

interface DefaultButtonProps {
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

export function DefaultButton({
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
}: DefaultButtonProps) {
    return (
        <div className="relative flex-1 sm:flex-initial" ref={dropdownRef}>
            <button
                type="button"
                onClick={onButtonClick}
                className={cn(
                    "cursor-pointer flex items-center justify-center gap-2 px-5 py-3 md:py-2.5 font-semibold text-sm rounded-lg md:rounded transition-all w-full sm:w-auto relative",
                    isMovieInAnyList
                        ? 'bg-white/10 text-white border border-white hover:bg-white/20'
                        : 'bg-white/10 text-white hover:bg-white/20 border border-white/15',
                    className
                )}
            >
                {isMovieInAnyList ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                <span>Danh sách</span>
                <ParticleBurst particles={particles} />
            </button>

            {isOpen && (
                <div className="absolute left-0 top-full mt-2 z-[999] w-72 rounded-xl border border-white/10 bg-[#121212]/95 backdrop-blur-md p-4 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-3">
                        <span className="text-sm font-semibold text-white">Lưu phim vào...</span>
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