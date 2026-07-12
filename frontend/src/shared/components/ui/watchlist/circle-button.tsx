'use client';

import React from 'react';
import { Plus, Check, X } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { ParticleBurst } from './particle-burst';
import { WatchlistDropdownContent } from './watchlist-dropdown';

interface CircleButtonProps {
    isMovieInAnyList: boolean;
    variant: 'watch-page' | 'circle';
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

export function CircleButton({
    isMovieInAnyList,
    variant,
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
}: CircleButtonProps) {
    const isWatchPage = variant === 'watch-page';

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={onButtonClick}
                title="Thêm vào danh sách xem"
                className={cn(
                    "cursor-pointer rounded-full flex items-center justify-center transition-all shrink-0 relative",
                    isWatchPage
                        ? cn(
                            "w-10 h-10 border-2",
                            isMovieInAnyList
                                ? "border-white bg-white/10 text-white hover:bg-white/20"
                                : "border-gray-500 hover:border-white bg-white/10 hover:bg-white/20 text-white"
                        )
                        : cn(
                            "w-[52px] h-[52px] md:w-11 md:h-11 border-2",
                            isMovieInAnyList
                                ? "bg-transparent text-white border-white hover:bg-white/10"
                                : "bg-transparent text-white hover:bg-white/10 border-white/20 hover:border-white/50"
                        ),
                    className
                )}
            >
                {isMovieInAnyList ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                <ParticleBurst particles={particles} />
            </button>

            {isOpen && (
                <div className={`absolute z-[999] w-72 rounded-xl border border-white/10 bg-[#121212]/95 backdrop-blur-md p-4 shadow-2xl animate-in fade-in duration-200 ${
                    isWatchPage
                        ? 'right-0 bottom-full mb-3 slide-in-from-bottom-2'
                        : 'left-0 top-full mt-2 slide-in-from-top-2'
                }`}>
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