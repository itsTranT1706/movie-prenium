import { Calendar, Clock, Languages } from 'lucide-react';
import { ExclusiveBadge } from './exclusive-badge';

interface MovieMetaBadgesProps {
    rating?: number;
    releaseDate?: string;
    duration?: number;
    quality?: string;
    isBilingual?: boolean;
    isExclusive?: boolean;
    className?: string;
}

export function MovieMetaBadges({ rating, releaseDate, duration, quality, isBilingual, isExclusive, className = '' }: MovieMetaBadgesProps) {
    return (
        <div className={`flex flex-wrap items-center gap-2 md:gap-3 ${className}`}>
            {isExclusive && <ExclusiveBadge className="text-xs" />}
            {rating && (
                <span className="flex items-center gap-1.5 px-2 py-0.5 border border-yellow-500/60 rounded text-sm font-bold bg-black/40 text-white shadow-sm">
                    <span className="text-[#f5c518]">IMDb</span>
                    <span>{rating.toFixed(1)}</span>
                </span>
            )}

            {releaseDate && (
                <span className="flex items-center gap-1 text-white text-sm">
                    <Calendar className="w-4 h-4" />
                    {new Date(releaseDate).getFullYear()}
                </span>
            )}

            {duration && (
                <span className="flex items-center gap-1 text-white text-sm">
                    <Clock className="w-4 h-4" />
                    {Math.floor(duration / 60)}h {duration % 60}m
                </span>
            )}

            {quality && (
                <span className="px-2 py-0.5 bg-gradient-to-r from-slate-100 via-yellow-100 to-zinc-300 text-zinc-900 text-xs font-black rounded-sm border-none shadow-sm">
                    {quality}
                </span>
            )}

            {isBilingual && (
                <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-sm border-2 border-white/90 shadow-sm bg-transparent">
                    <Languages className="w-3.5 h-3.5 text-purple-300" />
                    <span className="bg-gradient-to-b from-purple-400 via-slate-200 to-white bg-clip-text text-transparent font-black normal-case text-xs">
                        Song Ngữ
                    </span>
                </span>
            )}
        </div>
    );
}
