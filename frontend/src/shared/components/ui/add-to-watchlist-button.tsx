'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Check, Loader2, ListPlus, Lock, Globe, X } from 'lucide-react';
import { useAuth } from '@/features/auth';
import { apiClient } from '@/shared/lib/api/client';
import { useRouter } from 'next/navigation';
import { cn } from '@/shared/lib/utils';

interface AddToWatchlistButtonProps {
    movie: any;
    className?: string;
    variant?: 'default' | 'watch-page' | 'circle' | 'netflix-tab';
}

export function AddToWatchlistButton({ movie, className = '', variant = 'default' }: AddToWatchlistButtonProps) {
    const { isAuthenticated } = useAuth();
    const router = useRouter();
    const queryClient = useQueryClient();
    const [isOpen, setIsOpen] = useState(false);
    const [isCreatingNew, setIsCreatingNew] = useState(false);
    const [newListName, setNewListName] = useState('');
    const [newListPublic, setNewListPublic] = useState(false);
    const [particles, setParticles] = useState<{ id: number; angle: number; distance: number; size: number; delay: number; color: string }[]>([]);
    const [activeExplosionListId, setActiveExplosionListId] = useState<string | null>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const movieId = movie.externalId || movie.slug || movie.id;

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
                setIsCreatingNew(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    // Fetch user's watchlists
    const { data: watchlistsData, isLoading: isLoadingLists } = useQuery({
        queryKey: ['watchlists'],
        queryFn: () => apiClient.getWatchlists(1, 100),
        enabled: isAuthenticated && isOpen,
    });

    const watchlists = watchlistsData?.data?.watchlists || [];

    // Fetch watchlists containing this movie
    const { data: containingData, isLoading: isLoadingContaining } = useQuery({
        queryKey: ['watchlists-containing', movieId],
        queryFn: () => apiClient.getWatchlistsContainingMovie(movieId),
        enabled: isAuthenticated && isOpen,
    });

    const containingListIds = containingData?.data || [];

    // Create watchlist mutation
    const createListMutation = useMutation({
        mutationFn: (data: { name: string; isPublic: boolean }) => apiClient.createWatchlist(data),
        onSuccess: (res) => {
            if (res.success) {
                toast.success('Đã tạo danh sách mới.');
                setNewListName('');
                setIsCreatingNew(false);
                queryClient.invalidateQueries({ queryKey: ['watchlists'] });
            } else {
                toast.error(res.error || 'Lỗi khi tạo danh sách.');
            }
        },
        onError: (err: any) => {
            toast.error(err?.message || 'Lỗi khi tạo danh sách.');
        },
    });

    // Toggle movie in watchlist mutation
    const toggleMovieMutation = useMutation({
        mutationFn: async ({ watchlistId, isAdded }: { watchlistId: string; isAdded: boolean }) => {
            if (isAdded) {
                // Currently added, remove it
                return apiClient.removeMovieFromWatchlist(watchlistId, movieId);
            } else {
                // Map the movie props to match backend expectations (avoid provider issue)
                const movieData = {
                    externalId: movie.externalId || (/^\d+$/.test(String(movie.id)) ? String(movie.id) : undefined),
                    title: movie.title || movie.name,
                    originalTitle: movie.originalTitle || movie.title || movie.name,
                    mediaType: movie.mediaType || 'movie',
                    description: movie.description || movie.overview,
                    posterUrl: movie.posterUrl || movie.poster_path,
                    backdropUrl: movie.backdropUrl || movie.backdrop_path,
                    trailerUrl: movie.trailerUrl,
                    releaseDate: movie.releaseDate || movie.release_date || movie.first_air_date,
                    duration: movie.duration,
                    rating: movie.rating || movie.vote_average,
                    genres: movie.genres || [],
                    provider: movie.provider || 'tmdb',
                    slug: movie.slug,
                };
                return apiClient.addMovieToWatchlist(watchlistId, movieId, movieData);
            }
        },
        onMutate: async ({ watchlistId, isAdded }) => {
            // Cancel outgoing refetches
            await queryClient.cancelQueries({ queryKey: ['watchlists-containing', movieId] });
            await queryClient.cancelQueries({ queryKey: ['watchlists'] });

            // Snapshot previous query data
            const previousContaining = queryClient.getQueryData(['watchlists-containing', movieId]);
            const previousWatchlists = queryClient.getQueryData(['watchlists']);

            // Optimistically update watchlists-containing
            queryClient.setQueryData(['watchlists-containing', movieId], (old: any) => {
                const currentIds = old?.data || [];
                const nextIds = isAdded 
                    ? currentIds.filter((id: string) => id !== watchlistId)
                    : [...currentIds, watchlistId];
                return {
                    ...old,
                    data: nextIds
                };
            });

            // Optimistically update watchlists count
            queryClient.setQueryData(['watchlists'], (old: any) => {
                const currentLists = old?.data?.watchlists || [];
                const nextLists = currentLists.map((list: any) => {
                    if (list.id === watchlistId) {
                        return {
                            ...list,
                            movieCount: Math.max(0, (list.movieCount || 0) + (isAdded ? -1 : 1))
                        };
                    }
                    return list;
                });

                return {
                    ...old,
                    data: {
                        ...(old?.data || {}),
                        watchlists: nextLists
                    }
                };
            });

            return { previousContaining, previousWatchlists };
        },
        onError: (err: any, variables, context: any) => {
            // Rollback on error
            if (context?.previousContaining) {
                queryClient.setQueryData(['watchlists-containing', movieId], context.previousContaining);
            }
            if (context?.previousWatchlists) {
                queryClient.setQueryData(['watchlists'], context.previousWatchlists);
            }
            toast.error(err?.message || 'Lỗi khi cập nhật danh sách.');
        },
        onSuccess: (res, variables) => {
            if (res.success) {
                toast.success(variables.isAdded ? 'Đã xóa khỏi danh sách.' : 'Đã thêm vào danh sách.');
            } else {
                toast.error(res.error || 'Lỗi khi cập nhật danh sách.');
                // Rollback on API failure
                queryClient.invalidateQueries({ queryKey: ['watchlists-containing', movieId] });
                queryClient.invalidateQueries({ queryKey: ['watchlists'] });
            }
        },
        onSettled: () => {
            // Sync with server
            queryClient.invalidateQueries({ queryKey: ['watchlists-containing', movieId] });
            queryClient.invalidateQueries({ queryKey: ['watchlists'] });
        },
    });

    const handleButtonClick = () => {
        if (!isAuthenticated) {
            toast.error('Vui lòng đăng nhập để lưu phim vào danh sách.');
            router.push('/login');
            return;
        }
        setIsOpen(!isOpen);
    };

    const handleCreateList = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newListName.trim()) return;
        if (watchlists.length >= 10) {
            toast.error('Bạn đã đạt giới hạn tối đa 10 danh sách.');
            return;
        }
        createListMutation.mutate({ name: newListName.trim(), isPublic: newListPublic });
    };

const triggerExplosion = () => {
        const colors = ['bg-rose-500', 'bg-amber-400', 'bg-red-500', 'bg-pink-500', 'bg-yellow-300', 'bg-rose-400'];
        const newParticles = Array.from({ length: 12 }).map((_, idx) => ({
            id: Date.now() + idx + Math.random(),
            angle: (idx * 30) + Math.random() * 15,
            distance: 30 + Math.random() * 30,
            size: 4 + Math.random() * 3,
            delay: Math.random() * 0.05,
            color: colors[Math.floor(Math.random() * colors.length)]
        }));

        setParticles(newParticles);
        setTimeout(() => {
            setParticles([]);
        }, 850);
    };

    const handleToggleList = (watchlistId: string, isAdded: boolean) => {
        // Prevent action if limit exceeded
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

    const isMovieInAnyList = containingListIds.length > 0;

    if (variant === 'netflix-tab') {
        return (
            <div className="relative" ref={dropdownRef}>
                <button
                    onClick={handleButtonClick}
                    className={cn(
                        "flex flex-col items-center justify-center gap-1.5 px-4 py-2 transition-colors",
                        isMovieInAnyList ? "text-white" : "text-gray-400 hover:text-white",
                        className
                    )}
                >
                    <div className="relative">
                        {isMovieInAnyList ? <Check className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
                        
                        {/* Particle Explosion */}
                        {particles.map((p) => {
                            const rad = (p.angle * Math.PI) / 180;
                            const x = Math.cos(rad) * p.distance;
                            const y = Math.sin(rad) * p.distance;
                            return (
                                <span
                                    key={p.id}
                                    className={cn("absolute rounded-full pointer-events-none animate-particle-pop z-[1000]", p.color)}
                                    style={{
                                        left: '50%',
                                        top: '50%',
                                        width: `${p.size}px`,
                                        height: `${p.size}px`,
                                        marginLeft: `${-p.size/2}px`,
                                        marginTop: `${-p.size/2}px`,
                                        '--pop-x': `${x}px`,
                                        '--pop-y': `${y}px`,
                                        animationDelay: `${p.delay}s`,
                                    } as React.CSSProperties}
                                />
                            );
                        })}
                    </div>
                    <span className="text-[10px] font-medium whitespace-nowrap">Danh sách</span>
                </button>

                {/* Dropdown menu */}
                {isOpen && (
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-4 z-[999] w-72 rounded-xl border border-white/10 bg-[#121212]/95 backdrop-blur-md p-4 shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200">
                        <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-3">
                            <span className="text-sm font-semibold text-white">Thêm vào Danh sách</span>
                            <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white transition-colors">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <DropdownContent
                            isLoading={isLoadingLists || isLoadingContaining}
                            watchlists={watchlists}
                            containingListIds={containingListIds}
                            isCreatingNew={isCreatingNew}
                            setIsCreatingNew={setIsCreatingNew}
                            newListName={newListName}
                            setNewListName={setNewListName}
                            newListPublic={newListPublic}
                            setNewListPublic={setNewListPublic}
                            handleCreateList={handleCreateList}
                            handleToggleList={handleToggleList}
                            isMutating={toggleMovieMutation.isPending || createListMutation.isPending}
                            particles={particles}
                            activeExplosionListId={activeExplosionListId}
                        />
                    </div>
                )}
            </div>
        );
    }

    if (variant === 'watch-page' || variant === 'circle') {
        const isWatchPage = variant === 'watch-page';
        return (
            <div className="relative" ref={dropdownRef}>
                <button
                    onClick={handleButtonClick}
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
                                "w-[52px] h-[52px] md:w-11 md:h-11 border backdrop-blur-md",
                                isMovieInAnyList
                                    ? "bg-black/40 text-white border-white hover:bg-white/10"
                                    : "bg-black/40 text-white hover:bg-white/10 border-white/20 hover:border-white/50"
                              ),
                        className
                    )}
                >
                    {isMovieInAnyList ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5" />}

                    {/* Particle Explosion */}
                    {particles.map((p) => {
                        const rad = (p.angle * Math.PI) / 180;
                        const x = Math.cos(rad) * p.distance;
                        const y = Math.sin(rad) * p.distance;
                        return (
                            <span
                                key={p.id}
                                className={cn("absolute rounded-full pointer-events-none animate-particle-pop z-[1000]", p.color)}
                                style={{
                                    left: '50%',
                                    top: '50%',
                                    width: `${p.size}px`,
                                    height: `${p.size}px`,
                                    marginLeft: `${-p.size/2}px`,
                                    marginTop: `${-p.size/2}px`,
                                    '--pop-x': `${x}px`,
                                    '--pop-y': `${y}px`,
                                    animationDelay: `${p.delay}s`,
                                } as React.CSSProperties}
                            />
                        );
                    })}
                </button>

                {/* Dropdown menu */}
                {isOpen && (
                    <div className={`absolute z-[999] w-72 rounded-xl border border-white/10 bg-[#121212]/95 backdrop-blur-md p-4 shadow-2xl animate-in fade-in duration-200 ${
                        isWatchPage 
                            ? 'right-0 bottom-full mb-3 slide-in-from-bottom-2' 
                            : 'left-0 top-full mt-2 slide-in-from-top-2'
                    }`}>
                        <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-3">
                            <span className="text-sm font-semibold text-white">Thêm vào Danh sách</span>
                            <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white transition-colors">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <DropdownContent
                            isLoading={isLoadingLists || isLoadingContaining}
                            watchlists={watchlists}
                            containingListIds={containingListIds}
                            isCreatingNew={isCreatingNew}
                            setIsCreatingNew={setIsCreatingNew}
                            newListName={newListName}
                            setNewListName={setNewListName}
                            newListPublic={newListPublic}
                            setNewListPublic={setNewListPublic}
                            handleCreateList={handleCreateList}
                            handleToggleList={handleToggleList}
                            isMutating={toggleMovieMutation.isPending || createListMutation.isPending}
                            particles={particles}
                            activeExplosionListId={activeExplosionListId}
                        />
                    </div>
                )}
            </div>
        );
    }

    // Default button style (on detail page)
    return (
        <div className="relative flex-1 sm:flex-initial" ref={dropdownRef}>
            <button
                type="button"
                onClick={handleButtonClick}
                className={`cursor-pointer flex items-center justify-center gap-2 px-5 py-3 md:py-2.5 font-semibold text-sm rounded-lg md:rounded transition-all w-full sm:w-auto relative ${
                    isMovieInAnyList
                        ? 'bg-white/10 text-white border border-white hover:bg-white/20'
                        : 'bg-white/10 text-white hover:bg-white/20 border border-white/15'
                } ${className}`}
            >
                {isMovieInAnyList ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                <span>Danh sách</span>

                {/* Particle Explosion */}
                {particles.map((p) => {
                    const rad = (p.angle * Math.PI) / 180;
                    const x = Math.cos(rad) * p.distance;
                    const y = Math.sin(rad) * p.distance;
                    return (
                        <span
                            key={p.id}
                            className={cn("absolute rounded-full pointer-events-none animate-particle-pop z-[1000]", p.color)}
                            style={{
                                left: '50%',
                                top: '50%',
                                width: `${p.size}px`,
                                height: `${p.size}px`,
                                marginLeft: `${-p.size/2}px`,
                                marginTop: `${-p.size/2}px`,
                                '--pop-x': `${x}px`,
                                '--pop-y': `${y}px`,
                                animationDelay: `${p.delay}s`,
                            } as React.CSSProperties}
                        />
                    );
                })}
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <div className="absolute left-0 top-full mt-2 z-[999] w-72 rounded-xl border border-white/10 bg-[#121212]/95 backdrop-blur-md p-4 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-3">
                        <span className="text-sm font-semibold text-white">Lưu phim vào...</span>
                        <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white transition-colors">
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                    <DropdownContent
                        isLoading={isLoadingLists || isLoadingContaining}
                        watchlists={watchlists}
                        containingListIds={containingListIds}
                        isCreatingNew={isCreatingNew}
                        setIsCreatingNew={setIsCreatingNew}
                        newListName={newListName}
                        setNewListName={setNewListName}
                        newListPublic={newListPublic}
                        setNewListPublic={setNewListPublic}
                        handleCreateList={handleCreateList}
                        handleToggleList={handleToggleList}
                        isMutating={toggleMovieMutation.isPending || createListMutation.isPending}
                        particles={particles}
                        activeExplosionListId={activeExplosionListId}
                    />
                </div>
            )}
        </div>
    );
}

// Sub-component for dropdown content
interface DropdownContentProps {
    isLoading: boolean;
    watchlists: any[];
    containingListIds: string[];
    isCreatingNew: boolean;
    setIsCreatingNew: (val: boolean) => void;
    newListName: string;
    setNewListName: (val: string) => void;
    newListPublic: boolean;
    setNewListPublic: (val: boolean) => void;
    handleCreateList: (e: React.FormEvent) => void;
    handleToggleList: (id: string, isAdded: boolean) => void;
    isMutating: boolean;
    particles: any[];
    activeExplosionListId: string | null;
}

function DropdownContent({
    isLoading,
    watchlists,
    containingListIds,
    isCreatingNew,
    setIsCreatingNew,
    newListName,
    setNewListName,
    newListPublic,
    setNewListPublic,
    handleCreateList,
    handleToggleList,
    isMutating,
    particles,
    activeExplosionListId,
}: DropdownContentProps) {
    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-6 text-gray-400 text-xs">
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                <span>Đang tải danh sách...</span>
            </div>
        );
    }

    if (isCreatingNew) {
        return (
            <form onSubmit={handleCreateList} className="space-y-3">
                <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-400 mb-1">Tên danh sách</label>
                    <input
                        type="text"
                        autoFocus
                        value={newListName}
                        onChange={(e) => setNewListName(e.target.value)}
                        placeholder="Nhập tên..."
                        maxLength={50}
                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-white"
                    />
                </div>
                <div className="flex items-center justify-between py-1">
                    <span className="text-xs text-gray-300">Công khai với mọi người</span>
                    <button
                        type="button"
                        onClick={() => setNewListPublic(!newListPublic)}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            newListPublic ? 'bg-white' : 'bg-gray-700'
                        }`}
                    >
                        <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full shadow ring-0 transition duration-200 ease-in-out ${
                                newListPublic ? 'bg-black translate-x-4' : 'bg-white translate-x-0'
                            }`}
                        />
                    </button>
                </div>
                <div className="flex gap-2 pt-2">
                    <button
                        type="button"
                        onClick={() => setIsCreatingNew(false)}
                        className="flex-1 bg-white/5 hover:bg-white/10 text-white rounded-lg py-1.5 text-xs font-semibold transition-colors"
                    >
                        Hủy
                    </button>
                    <button
                        type="submit"
                        disabled={!newListName.trim() || isMutating}
                        className="flex-1 bg-white hover:bg-zinc-200 text-black rounded-lg py-1.5 text-xs font-semibold transition-colors disabled:opacity-50"
                    >
                        Tạo
                    </button>
                </div>
            </form>
        );
    }

    return (
        <div className="space-y-3">
            {watchlists.length === 0 ? (
                <div className="text-center py-4 text-xs text-gray-400">Bạn chưa có danh sách nào.</div>
            ) : (
                <div className="max-h-48 overflow-y-auto space-y-1.5 scrollbar-thin pr-1">
                    {watchlists.map((list) => {
                        const isAdded = containingListIds.includes(list.id);
                        return (
                            <button
                                key={list.id}
                                onClick={() => handleToggleList(list.id, isAdded)}
                                className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-white/5 transition-colors text-left group"
                            >
                                <div className="flex items-center gap-2">
                                    <div className="relative flex items-center justify-center">
                                        <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all duration-200 active:scale-95 ${
                                            isAdded
                                                ? 'bg-white border-white text-black scale-100'
                                                : 'border-white/20 group-hover:border-white/40 scale-95'
                                        }`}>
                                            {isAdded && <Check className="w-3 h-3 stroke-[3] animate-in zoom-in-50 duration-150" />}
                                        </div>
                                        {/* Particle Explosion */}
                                        {activeExplosionListId === list.id && particles.map((p) => {
                                            const rad = (p.angle * Math.PI) / 180;
                                            const x = Math.cos(rad) * p.distance;
                                            const y = Math.sin(rad) * p.distance;
                                            return (
                                                <span
                                                    key={p.id}
                                                    className={cn("absolute rounded-full pointer-events-none animate-particle-pop z-30", p.color)}
                                                    style={{
                                                        left: '50%',
                                                        top: '50%',
                                                        width: `${p.size}px`,
                                                        height: `${p.size}px`,
                                                        marginLeft: `${-p.size/2}px`,
                                                        marginTop: `${-p.size/2}px`,
                                                        '--pop-x': `${x}px`,
                                                        '--pop-y': `${y}px`,
                                                        animationDelay: `${p.delay}s`,
                                                    } as React.CSSProperties}
                                                />
                                            );
                                        })}
                                    </div>
                                    <span className="text-xs font-medium text-gray-200 group-hover:text-white truncate max-w-[160px]">
                                        {list.name}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5 text-[10px] text-gray-400">
                                    {list.isPublic ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                                    <span>({list.movieCount || 0}/20)</span>
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}

            <button
                type="button"
                onClick={() => setIsCreatingNew(true)}
                disabled={watchlists.length >= 10}
                className="w-full flex items-center justify-center gap-2 border border-dashed border-white/20 hover:border-white/40 rounded-lg py-2 text-xs font-semibold text-gray-300 hover:text-white transition-all disabled:opacity-50"
            >
                <ListPlus className="w-4 h-4" />
                <span>Tạo danh sách mới ({watchlists.length}/10)</span>
            </button>
        </div>
    );
}
