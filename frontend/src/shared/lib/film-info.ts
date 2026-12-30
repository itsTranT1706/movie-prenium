/** What our CMS knows about a movie we host. Only what is known is present. */
export interface FilmInfo {
    ageRating?: string;
    imdbRating?: number;
    imdbVotes?: number;
    /** Percent. */
    rottenTomatoes?: number;
    /** Out of 100. */
    metacritic?: number;
    awards?: string;
    tagline?: string;
    studios?: { name: string; logoPath?: string }[];
    /** Labels of the sound tracks. */
    audio?: string[];
    /** The best a viewer can get: '4K', '2K', 'FHD', 'HD' or 'SD'. */
    quality?: string;
}

interface Rated {
    rating?: number | null;
    ageRating?: string | null;
    isExclusive?: boolean;
    info?: FilmInfo;
}

export interface Score {
    source: 'IMDb' | 'TMDB' | 'Rotten Tomatoes' | 'Metacritic';
    value: string;
}

/** The one score a card has room for. `rating` comes from TMDB, though the site has always shown it as IMDb. */
export function mainScore({ rating, isExclusive, info }: Rated): Score | null {
    if (isExclusive && info?.imdbRating) return { source: 'IMDb', value: info.imdbRating.toFixed(1) };
    return rating ? { source: isExclusive ? 'TMDB' : 'IMDb', value: rating.toFixed(1) } : null;
}

/** The banners print the score of the other movies as it comes. */
export function bannerScore(movie: Rated): { source: string; value: string | number } | null {
    return movie.isExclusive ? mainScore(movie) : { source: 'IMDb', value: movie.rating ?? 0 };
}

/** Every score, for the movie's own page. */
export function allScores(movie: Rated): Score[] {
    const main = mainScore(movie);
    const { info, isExclusive, rating } = movie;
    if (!isExclusive || !info) return main ? [main] : [];
    return [
        ...(main?.source === 'IMDb' ? [main] : []),
        ...(info.rottenTomatoes !== undefined ? [{ source: 'Rotten Tomatoes' as const, value: `${info.rottenTomatoes}%` }] : []),
        ...(info.metacritic !== undefined ? [{ source: 'Metacritic' as const, value: String(info.metacritic) }] : []),
        ...(rating ? [{ source: 'TMDB' as const, value: rating.toFixed(1) }] : []),
    ];
}

/** Rotten Tomatoes itself shows a splat instead of a tomato below 60%. */
export function scoreLogo(source: string, value: string | number): string {
    if (source === 'Rotten Tomatoes') return `/scores/rt-${parseInt(String(value), 10) >= 60 ? 'fresh' : 'rotten'}.svg`;
    return `/scores/${source.toLowerCase()}.svg`;
}

/** A movie we host shows its real label or none; the others keep `usual`. */
export function ageLabel(movie: Rated, usual?: string): string | undefined {
    return movie.isExclusive ? movie.info?.ageRating : movie.ageRating || usual;
}

/** "Won 2 Oscars. 126 wins & 375 nominations total" in Vietnamese. A sentence of another form stays as it is. */
export function awardsText(awards: string): string {
    const parts = awards.split('.').map((part) => part.trim()).filter(Boolean).map((part) => {
        const major = /^(Won|Nominated for) (\d+) (.+?)$/.exec(part);
        if (major) {
            const [, verb, count, name] = major;
            const prize = name.replace(/\b(Oscar|Golden Globe|Emmy|BAFTA Award|BAFTA Film Award)s\b/, '$1').replace(/\bEmmys?\b/, 'Emmy');
            return `${count} ${verb === 'Won' ? 'giải' : 'đề cử'} ${prize}`;
        }
        const total = /^(?:(\d+) wins?)?(?: & )?(?:(\d+) nominations?)?(?: total)?$/.exec(part);
        if (!total || (!total[1] && !total[2])) return part;
        return [total[1] && `${total[1]} giải thưởng`, total[2] && `${total[2]} đề cử`].filter(Boolean).join(', ');
    });
    return parts.join(' · ');
}
