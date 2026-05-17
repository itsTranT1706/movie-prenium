'use client';

interface GenreTagsProps {
    genres?: string[];
    className?: string;
    variant?: 'pill' | 'minimal';
}

/**
 * Renders a list of genre pill badges or minimal text list.
 * Used in movie-detail-client, watch-page-client, hover-preview-card.
 */
export function GenreTags({ genres, className, variant = 'pill' }: GenreTagsProps) {
    if (!genres || genres.length === 0) return null;

    if (variant === 'minimal') {
        return (
            <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-gray-300 ${className ?? ''}`}>
                {genres.map((genre, index) => (
                    <div key={genre} className="flex items-center gap-2">
                        <span>{genre}</span>
                        {index < genres.length - 1 && (
                            <span className="w-1 h-1 rounded-full bg-gray-500 flex-shrink-0" />
                        )}
                    </div>
                ))}
            </div>
        );
    }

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
