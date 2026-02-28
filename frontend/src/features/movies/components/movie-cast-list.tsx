'use client';

import { useEffect, useState } from 'react';
import { MovieCast } from '@/types';
import { movieService } from '../api/movie.service';
import { NavigationLink } from '@/shared/components/ui';

interface MovieCastListProps {
    movieId: string;
    externalId?: string;
    initialCast?: MovieCast[];
}

export function MovieCastList({ movieId, externalId, initialCast = [] }: MovieCastListProps) {
    // Take top 12 actors for display
    const cast = Array.isArray(initialCast) ? initialCast.slice(0, 12) : [];

    if (cast.length === 0) {
        return null;
    }

    return (
        <div className="mt-4 border-t border-white/5 pt-4">
            <h3 className="text-sm font-bold text-white mb-3 uppercase tracking-widest text-opacity-70">Diễn viên chính</h3>
            <div className="flex flex-wrap gap-3">
                {cast.map((actor) => (
                    <NavigationLink
                        key={actor.id}
                        href={`/actors/${actor.id}`}
                        className="flex flex-col items-center gap-1.5 w-16 group cursor-pointer"
                    >
                        <div className="relative w-16 h-16 rounded-full overflow-hidden border border-white/10 group-hover:border-white/50 transition-all bg-zinc-800">
                            {actor.profileUrl ? (
                                <img
                                    src={actor.profileUrl}
                                    alt={actor.name}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-zinc-500 font-bold text-sm">
                                    {actor.name.charAt(0)}
                                </div>
                            )}
                        </div>
                        <div className="text-center w-full">
                            <p className="text-[10px] font-semibold text-white truncate w-full group-hover:text-primary transition-colors">
                                {actor.name}
                            </p>
                            <p className="text-[9px] text-gray-500 truncate w-full">
                                {actor.character}
                            </p>
                        </div>
                    </NavigationLink>
                ))}
            </div>
        </div>
    );
}
