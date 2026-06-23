'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { movieService } from '@/features/movies/api/movie.service';
import { Search, Loader2 } from 'lucide-react';
import { SimplePagination } from '@/features/movies';
import { CinematicFallback } from '@/shared/components/ui/cinematic-fallback';

interface Actor {
    id: string;
    externalId: string;
    name: string;
    profileUrl: string | null;
    knownForDepartment: string | null;
}

export function ActorTab() {
    const [actors, setActors] = useState<Actor[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [debouncedSearch, setDebouncedSearch] = useState('');

    const handleSearchSubmit = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        setDebouncedSearch(searchQuery);
        setPage(1);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSearchSubmit();
        }
    };

    useEffect(() => {
        const fetchActors = async () => {
            setLoading(true);
            try {
                const response = await movieService.getActors(page, 24, debouncedSearch);
                const resData = response.data || [];
                setActors(resData);
                if (response.pagination) {
                    setTotalPages(response.pagination.totalPages || 1);
                }
            } catch (error) {
                console.error('Failed to load actors list:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchActors();
    }, [page, debouncedSearch]);

    return (
        <div className="animate-in fade-in duration-500">
            {/* Search Bar & Section Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 border-b border-zinc-900 pb-8">
                <div>
                    <h2 className="text-2xl font-black text-white mb-2">Tất Cả Diễn Viên</h2>
                    <p className="text-zinc-500 text-xs">
                        {debouncedSearch ? `Kết quả tìm kiếm cho "${debouncedSearch}"` : 'Danh sách diễn viên được tổng hợp từ các tác phẩm'}
                    </p>
                </div>

                <form 
                    onSubmit={handleSearchSubmit}
                    className="w-full md:w-96 flex items-center bg-[#121214] border border-white/20 rounded-lg overflow-hidden focus-within:border-white/40 transition-colors group"
                >
                    <div className="flex-1 relative flex items-center">
                        <Search className="absolute left-3.5 w-[18px] h-[18px] text-zinc-400" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm diễn viên..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={handleKeyDown}
                            className="w-full bg-transparent py-2.5 pl-10 pr-3 text-white placeholder-zinc-500 text-[14px] focus:outline-none"
                        />
                    </div>
                    <div className="w-[1px] self-stretch bg-white/20" />
                    <button 
                        type="submit"
                        className="bg-[#242426] hover:bg-[#2c2c2e] text-white px-5 py-2.5 font-bold text-[14px] transition-colors shrink-0 whitespace-nowrap"
                    >
                        Tìm kiếm
                    </button>
                </form>
            </div>

            {/* Grid List Content */}
            {loading ? (
                <div className="flex items-center justify-center min-h-[300px]">
                    <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
                </div>
            ) : actors.length === 0 ? (
                <div className="text-center py-20 bg-zinc-950/20 border border-zinc-900/50 rounded-xl">
                    <p className="text-zinc-500 text-sm">Không tìm thấy diễn viên nào khớp với tìm kiếm.</p>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5 md:gap-6">
                        {actors.map((actor) => (
                            <Link 
                                key={actor.id} 
                                href={`/actors/${actor.externalId}`}
                                className="group relative aspect-[3/4] w-full rounded-lg overflow-hidden transition-all duration-300 hover:scale-105 cursor-pointer shadow-md"
                            >
                                <div className="absolute inset-0 z-0">
                                    {actor.profileUrl ? (
                                        <img
                                            src={actor.profileUrl}
                                            alt={actor.name}
                                            className="w-full h-full object-cover object-top transition-all duration-300 group-hover:brightness-110"
                                        />
                                    ) : (
                                        <div className="w-full h-full relative">
                                            <CinematicFallback />
                                        </div>
                                    )}
                                </div>
                                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/95 via-black/50 to-transparent z-10 transition-colors duration-300 group-hover:from-red-950/95" />
                                <div className="absolute bottom-0 left-0 right-0 p-4 z-20 flex flex-col justify-end min-h-[50%]">
                                    <h3 className="font-extrabold text-white text-sm sm:text-base leading-tight line-clamp-2 text-center group-hover:text-white transition-colors">
                                        {actor.name}
                                    </h3>
                                    <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-400 text-center mt-1.5 opacity-80">
                                        {actor.knownForDepartment || 'Acting'}
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>

                    <div className="mt-8">
                        <SimplePagination
                            currentPage={page}
                            totalPages={totalPages}
                            onPageChange={setPage}
                        />
                    </div>
                </>
            )}
        </div>
    );
}
