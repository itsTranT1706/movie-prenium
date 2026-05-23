import { Injectable, Inject } from '@nestjs/common';
import {
    CURATED_MOVIE_REPOSITORY,
    ICuratedMovieRepository,
    CuratedMovie,
} from '../domain';

export interface AddCuratedMovieInput {
    listKey: string;
    externalId?: string;
    slug?: string;
    title: string;
    originalTitle?: string;
    mediaType?: 'MOVIE' | 'TV';
    description?: string;
    posterUrl?: string;
    backdropUrl?: string;
    logoUrl?: string;
    trailerUrl?: string;
    releaseDate?: string;
    duration?: number;
    rating?: number;
    genres?: string[];
    episodeCurrent?: string;
    quality?: string;
    lang?: string;
    order?: number;
    isActive?: boolean;
}

@Injectable()
export class AddCuratedMovieUseCase {
    constructor(
        @Inject(CURATED_MOVIE_REPOSITORY)
        private readonly repository: ICuratedMovieRepository,
    ) { }

    async execute(input: AddCuratedMovieInput) {
        try {
            // Check if movie already exists in this specific list
            if (input.externalId) {
                const existing = await this.repository.findByExternalId(input.listKey, input.externalId);
                if (existing) {
                    return {
                        isFailure: true,
                        error: { message: `Movie already exists in the ${input.listKey} list` },
                    };
                }
            }

            const movie = await this.repository.create({
                ...input,
                mediaType: (input.mediaType as any) || 'MOVIE',
                releaseDate: input.releaseDate || undefined,
                genres: input.genres || [],
                episodeCurrent: input.episodeCurrent || undefined,
                quality: input.quality || undefined,
                lang: input.lang || undefined,
                backdrops: [],
                posters: [],
            });

            return { isFailure: false, value: movie };
        } catch (error: any) {
            return {
                isFailure: true,
                error: { message: error.message || 'Failed to add movie to curated list' },
            };
        }
    }
}
