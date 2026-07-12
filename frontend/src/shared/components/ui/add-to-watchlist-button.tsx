'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/features/auth';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useParticleExplosion } from './watchlist/use-particle-explosion';
import { useWatchlistData } from './watchlist/use-watchlist-data';
import { useWatchlistMutations } from './watchlist/use-watchlist-mutations';
import { NetflixTabButton } from './watchlist/netflix-tab-button';
import { CircleButton } from './watchlist/circle-button';
import { DefaultButton } from './watchlist/default-button';

interface AddToWatchlistButtonProps {
    movie: any;
    className?: string;
    variant?: 'default' | 'watch-page' | 'circle' | 'netflix-tab';
}

export function AddToWatchlistButton({ movie, className = '', variant = 'default' }: AddToWatchlistButtonProps) {
    const { isAuthenticated } = useAuth();
    const router = useRouter();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const { particles, triggerExplosion } = useParticleExplosion();

    const movieId = movie.externalId || movie.slug || movie.id;

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    const { watchlists, isLoadingLists, containingListIds, isLoadingContaining } = useWatchlistData(movieId, isAuthenticated, isOpen);
    const { createListMutation, toggleMovieMutation } = useWatchlistMutations(movieId, movie);

    const isMovieInAnyList = containingListIds.length > 0;
    const isMutating = toggleMovieMutation.isPending || createListMutation.isPending;

    const handleButtonClick = () => {
        if (!isAuthenticated) {
            toast.error('Vui lòng đăng nhập để lưu phim vào danh sách.');
            router.push('/login');
            return;
        }
        setIsOpen(!isOpen);
    };

    const handleCreateList = (name: string, isPublic: boolean) => {
        if (!name) return;
        if (watchlists.length >= 10) {
            toast.error('Bạn đã đạt giới hạn tối đa 10 danh sách.');
            return;
        }
        createListMutation.mutate({ name, isPublic });
    };

    const handleToggleList = (watchlistId: string, isAdded: boolean) => {
        if (!isAdded) {
            const list = watchlists.find(w => w.id === watchlistId);
            if (list && list.movieCount && list.movieCount >= 20) {
                toast.error('Danh sách này đã đạt giới hạn tối đa 20 phim.');
                return;
            }
            triggerExplosion();
        }
        toggleMovieMutation.mutate({ watchlistId, isAdded });
    };

    const sharedProps = {
        isMovieInAnyList,
        particles,
        watchlists,
        containingListIds,
        isLoadingLists,
        isLoadingContaining,
        isMutating,
        handleToggleList,
        handleCreateList,
        onButtonClick: handleButtonClick,
        isOpen,
        onClose: () => setIsOpen(false),
        dropdownRef,
        className,
    };

    if (variant === 'netflix-tab') {
        return <NetflixTabButton {...sharedProps} />;
    }

    if (variant === 'watch-page' || variant === 'circle') {
        return <CircleButton {...sharedProps} variant={variant} />;
    }

    return <DefaultButton {...sharedProps} />;
}