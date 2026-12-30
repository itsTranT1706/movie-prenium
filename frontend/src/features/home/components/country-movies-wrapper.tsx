import { serverApi } from '@/shared/lib/api/server';
import { CountryMoviesSection } from './country-movie-row';

import type { FilmInfo } from '@/shared/lib/film-info';

interface CountryMovie {
    id: string;
    externalId?: string;
    title: string;
    subtitle?: string;
    backdropUrl: string;
    episodeCount?: number;
    rating?: number;
    isExclusive?: boolean;
    info?: FilmInfo;
    gradientColor?: string;
    quality?: string;
    lang?: string;
    isBilingual?: boolean;
    isNew?: boolean;
    episodeCurrent?: string;
    logoUrl?: string;
    slug?: string;
    provider?: string;
    genres?: string[];
    year?: number;
}

/**
 * Server Component wrapper for CountryMoviesSection
 * Fetches data on server and passes to client component
 */
export async function CountryMoviesWrapper() {
    let koreanData: any[] = [];
    let chineseData: any[] = [];
    let usukData: any[] = [];

    try {
        const sections = await serverApi.getCountrySections();
        koreanData = sections.korea || [];
        chineseData = sections.china || [];
        usukData = sections.usuk || [];
    } catch (error) {
        console.error('Failed to fetch curated country movies:', error);
    }

    const mapMovie = (movie: any): CountryMovie => ({
        id: movie.id,
        externalId: movie.externalId,
        slug: movie.slug,
        title: movie.title,
        subtitle: movie.originalTitle,
        backdropUrl: movie.backdropUrl || movie.posterUrl || '',
        episodeCount: movie.episodeCurrent ? parseInt(movie.episodeCurrent.replace(/\D/g, '')) : undefined,
        rating: movie.rating,
        isExclusive: movie.isExclusive,
        info: movie.info,
        quality: movie.quality,
        lang: movie.lang,
        isNew: true,
        episodeCurrent: movie.episodeCurrent,
        logoUrl: movie.logoUrl,
        provider: movie.provider,
        isBilingual: movie.isBilingual,
        genres: movie.genres,
        year: movie.year,
    });

    const koreanMovies = (koreanData || []).map(mapMovie);
    const chineseMovies = (chineseData || []).map(mapMovie);
    const usukMovies = (usukData || []).map(mapMovie);

    return (
        <CountryMoviesSection
            koreanMovies={koreanMovies}
            chineseMovies={chineseMovies}
            usukMovies={usukMovies}
        />
    );
}
