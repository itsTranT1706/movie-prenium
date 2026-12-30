import type { FilmInfo } from '@/shared/lib/film-info';
export type UserTier = 'FREE' | 'PRO';

export interface User {
    id: string;
    email: string;
    name?: string;
    avatar?: string;
    backdrop?: string;
    bio?: string;
    gender?: string;
    role: 'USER' | 'ADMIN';
    createdAt?: string;
    tier?: UserTier;
    isActivated?: boolean;
    /** Code shown over protected videos; only in the admin list, once the account has played one. */
    watermarkCode?: string | null;
}

export interface AuthResponse {
    user: User;
    accessToken: string;
}

export interface Movie {
    id: string;
    externalId?: string;
    slug?: string;
    title: string;
    originalTitle?: string;
    mediaType: 'movie' | 'tv';
    description?: string;
    posterUrl?: string;
    backdropUrl?: string;
    logoUrl?: string;
    backdrops?: string[];
    posters?: string[];
    trailerUrl?: string;
    releaseDate?: string;
    duration?: number;
    rating?: number;
    genres: string[];
    cast?: string[];
    director?: string[];
    country?: string[];
    quality?: string;
    lang?: string;
    episodeCurrent?: string;
    ageRating?: string;
    provider?: string;
    year?: number;
    /** We host a copy of it ourselves. */
    isExclusive?: boolean;
    info?: FilmInfo;
}

export interface MovieWithSources extends Movie {
    sources: StreamSource[];
}

export interface StreamSource {
    provider: string;
    serverName: string;
    quality: string;
    language: string;
    episodes: Episode[];
}

export interface Episode {
    episodeNumber: number;
    title?: string;
    slug: string;
    streamUrl?: string;
    embedUrl?: string;
}

export interface Favorite {
    id: string;
    movieId: string;
    notifyOnNewEpisode?: boolean;
    notifyWhenAvailable?: boolean;
    availabilityStatus?: 'PENDING' | 'NOTIFIED' | 'DISMISSED';
    createdAt: string;
}

export interface MovieCast {
    id: number;
    name: string;
    originalName: string;
    character: string;
    profileUrl: string | null;
    order: number;
}

export interface ActorProfile {
    id: number;
    name: string;
    biography: string;
    birthday: string | null;
    deathday: string | null;
    placeOfBirth: string | null;
    profileUrl: string | null;
    knownForDepartment: string;
    movies: Movie[];
}

export interface CuratedMovie {
    id: string;
    externalId: string | null;
    movieId?: string | null;
    movie?: Movie | null;
    order: number;
    isActive: boolean;
    listKey: string;
    ageRating?: string | null;
    category?: string | null;
    createdAt?: string;
    updatedAt?: string;
}

export interface UnifiedSearchResponse {
    movies: Movie[];
    actors: any[];
    productionCompanies: any[];
    totals?: {
        movies: number;
        actors: number;
        productionCompanies: number;
    };
}

export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    limit: number;
}
