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
        <div className="mt-2">
            <div className="flex flex-wrap gap-x-6 gap-y-8 justify-start">
                {cast.map((actor) => {
                    // Fallback cast from KKPhim uses index as ID (0, 1, 2...)
                    const isFallback = typeof actor.id === 'number' && actor.id < 1000;
                    const href = isFallback ? '#' : `/actors/${actor.id}`;
                    
                    return (
                    <NavigationLink
                        key={actor.id}
                        href={href}
                        className={`flex flex-col items-center gap-2 w-24 group ${isFallback ? 'cursor-default' : 'cursor-pointer'}`}
                        onClick={(e) => { if (isFallback) e.preventDefault(); }}
                    >
                        <div className="relative w-24 h-24 rounded-full overflow-hidden border border-white/10 group-hover:border-white/40 transition-all bg-zinc-800 shadow-md">
                            {actor.profileUrl ? (
                                <img
                                    src={actor.profileUrl}
                                    alt={actor.originalName || actor.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-zinc-400 font-black text-lg uppercase bg-zinc-900">
                                    {(actor.originalName || actor.name).charAt(0)}
                                </div>
                            )}
                        </div>
                        <div className="text-center w-full mt-0.5">
                            <p 
                                className="text-xs font-bold text-white truncate w-full group-hover:text-primary transition-colors leading-tight"
                                title={actor.originalName || actor.name}
                            >
                                {actor.originalName || actor.name}
                            </p>
                            <p 
                                className="text-[10px] text-zinc-500 truncate w-full mt-0.5"
                                title={actor.character}
                            >
                                {actor.character}
                            </p>
                        </div>
                    </NavigationLink>
                )})}
            </div>
        </div>
    );
}
