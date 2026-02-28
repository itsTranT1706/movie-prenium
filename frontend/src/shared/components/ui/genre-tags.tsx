'use client';

interface GenreTagsProps {
    genres?: string[];
    className?: string;
}

/**
 * Renders a list of genre pill badges.
 * Used in movie-detail-client, watch-page-client, hover-preview-card.
 */
export function GenreTags({ genres, className }: GenreTagsProps) {
    if (!genres || genres.length === 0) return null;
    return (
        <div className={`flex flex-wrap gap-2 mb-4 ${className ?? ''}`}>
            {genres.map((genre) => (
                <span
                    key={genre}
                    className="shrink-0 px-3 py-1 bg-zinc-800/50 border border-white/10 text-gray-300 text-xs font-medium rounded-full hover:bg-white/10 hover:border-white/20 hover:text-white transition-all cursor-default backdrop-blur-sm"
                >
                    {genre}
                </span>
            ))}
        </div>
    );
}
