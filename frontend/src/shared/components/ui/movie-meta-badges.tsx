import { Calendar, Clock } from 'lucide-react';

interface MovieMetaBadgesProps {
    rating?: number;
    releaseDate?: string;
    duration?: number;
    quality?: string;
    className?: string;
}

export function MovieMetaBadges({ rating, releaseDate, duration, quality, className = '' }: MovieMetaBadgesProps) {
    return (
        <div className={`flex flex-wrap items-center gap-2 md:gap-3 ${className}`}>
            {rating && (
                <span className="flex items-center gap-1.5 px-2 py-0.5 border border-yellow-500/60 rounded text-sm font-bold bg-black/40 text-white shadow-sm">
                    <span className="text-[#f5c518]">IMDb</span>
                    <span>{rating.toFixed(1)}</span>
                </span>
            )}

            {releaseDate && (
                <span className="flex items-center gap-1 text-gray-400 text-sm">
                    <Calendar className="w-4 h-4" />
                    {new Date(releaseDate).getFullYear()}
                </span>
            )}

            {duration && (
                <span className="flex items-center gap-1 text-gray-400 text-sm">
                    <Clock className="w-4 h-4" />
                    {Math.floor(duration / 60)}h {duration % 60}m
                </span>
            )}

            {quality && (
                <span className="px-2 py-0.5 bg-[#0057e3] text-white text-xs font-bold rounded-sm">
                    {quality}
                </span>
            )}
        </div>
    );
}
